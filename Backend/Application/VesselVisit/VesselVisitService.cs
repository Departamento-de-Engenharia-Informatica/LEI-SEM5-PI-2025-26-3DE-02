using System.Linq;
using Application.VesselVisit.Dtos;
using Domain.Common;
using Domain.VesselVisit;
using Domain.Vessel;
using Domain.Shared;
using Domain.Staff;
using Domain.Dock;
using Domain.ShippingAgent;
using Domain.Auth;

namespace Application.VesselVisit;

public class VesselVisitService : IVesselVisitService
{
    private readonly IVesselVisitRepository _vesselVisitRepository;
    private readonly IVesselRecordRepository _vesselRecordRepository;
    private readonly IStaffMemberRepository _staffMemberRepository;
    private readonly IDocksRepository _docksRepository;
    private readonly IRepresentativeRepository _representativeRepository;
    private readonly IUserRepository _userRepository;
    private readonly IUnitOfWork _unitOfWork;

    private const string PORT_AUTHORITY_OFFICER_QUALIFICATION = "PAO";

    public VesselVisitService(
        IVesselVisitRepository vesselVisitRepository,
        IVesselRecordRepository vesselRecordRepository,
        IStaffMemberRepository staffMemberRepository,
        IDocksRepository docksRepository,
        IRepresentativeRepository representativeRepository,
        IUserRepository userRepository,
        IUnitOfWork unitOfWork)
    {
        _vesselVisitRepository = vesselVisitRepository;
        _vesselRecordRepository = vesselRecordRepository;
        _staffMemberRepository = staffMemberRepository;
        _docksRepository = docksRepository;
        _representativeRepository = representativeRepository;
        _userRepository = userRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<List<VesselVisitDto>> GetAll(UserId userId, Role userRole)
    {
        var vesselVisits = await _vesselVisitRepository.GetAllAsync();
        return await FilterByRole(vesselVisits, userId, userRole);
    }

    public async Task<VesselVisitDto> GetById(int id, UserId userId, Role userRole)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        await ValidateAccess(vesselVisit, userId, userRole);
        return MapToDto(vesselVisit);
    }

    public async Task<List<VesselVisitDto>> GetByImoNumber(string imoNumber, UserId userId, Role userRole)
    {
        var vesselVisits = await _vesselVisitRepository.GetByImoNumberAsync(imoNumber);
        return await FilterByRole(vesselVisits.ToList(), userId, userRole);
    }

    public async Task<List<VesselVisitDto>> GetByStatus(VesselVisitStatus status, UserId userId, Role userRole)
    {
        var vesselVisits = await _vesselVisitRepository.GetByStatusAsync(status);
        return await FilterByRole(vesselVisits.ToList(), userId, userRole);
    }

    public async Task<List<VesselVisitDto>> GetByTime(DateTime from, DateTime to, UserId userId, Role userRole)
    {
        var vesselVisits = await _vesselVisitRepository.GetByTimeAsync(from, to);
        return await FilterByRole(vesselVisits.ToList(), userId, userRole);
    }

    public async Task<VesselVisitDto> Create(CreateVesselVisitDto dto, UserId userId)
    {
        dto.Validate();
        
        // Get the representative for this user
        var representative = await _representativeRepository.GetByUserIdAsync(userId);
        if (representative == null)
            throw new BadRequestHttpException("User is not associated with a representative profile.");
        
        if (representative.Status == RepresentativeStatus.Inactive)
            throw new BadRequestHttpException("Your representative profile is inactive.");
        
        var vessel = await _vesselRecordRepository.GetByIdAsync(new Imo(dto.ImoNumber));
        if (vessel == null)
            throw new NotFoundHttpException($"Vessel with IMO '{dto.ImoNumber}' not found.");
        
        var vesselVisit = new Domain.VesselVisit.VesselVisit(
            dto.ImoNumber,
            dto.EstimatedArrival,
            dto.EstimatedDeparture,
            representative.Id.AsInt());
        
        if (dto.CargoManifests != null)
        {
            foreach (var manifestDto in dto.CargoManifests)
            {
                var manifest = new CargoManifest(manifestDto.ManifestType);
                
                foreach (var containerDto in manifestDto.Containers)
                {
                    var container = new Container(
                        new ContainerID(containerDto.ContainerID),
                        containerDto.CargoDescription,
                        containerDto.CargoType,
                        containerDto.Bay,
                        containerDto.Row,
                        containerDto.Tier);
                    
                    manifest.AddContainer(container);
                }
                
                vesselVisit.AddCargoManifest(manifest);
            }
        }

        if (dto.CrewMembers != null)
        {
            foreach (var crewDto in dto.CrewMembers)
            {
                vesselVisit.AddCrewMember(
                    crewDto.Name,
                    new CitizenID(crewDto.CitizenID),
                    crewDto.Nationality);
            }
        }
        
        var savedVesselVisit = await _vesselVisitRepository.AddAsync(vesselVisit);
        await _unitOfWork.CommitAsync();
        return MapToDto(savedVesselVisit);
    }

    public async Task<VesselVisitDto> Update(int id, UpdateVesselVisitDto dto, UserId userId)
    {
        dto.Validate();

        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        var representative = await _representativeRepository.GetByUserIdAsync(userId);
        var repOrgId = representative?.ShippingAgentOrganizationId;
        if (representative == null || repOrgId == null)
            throw new ForbiddenException("You do not have permission to modify this vessel visit.");
        
        // Check if the vessel visit creator is from the same organization
        var creatorRep = await _representativeRepository.GetByIdAsync(new CitizenId(vesselVisit.CreatedBy));
        var creatorOrgId = creatorRep?.ShippingAgentOrganizationId;
        if (creatorRep == null || creatorOrgId == null || !creatorOrgId.Equals(repOrgId))
            throw new ForbiddenException("You do not have permission to modify this vessel visit.");

        vesselVisit.UpdateEstimatedTimes(dto.EstimatedArrival, dto.EstimatedDeparture);

        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> Submit(int id, UserId userId)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        var representative = await _representativeRepository.GetByUserIdAsync(userId);
        var repOrgId = representative?.ShippingAgentOrganizationId;
        if (representative == null || repOrgId == null)
            throw new ForbiddenException("You do not have permission to submit this vessel visit.");
        
        // Check if the vessel visit creator is from the same organization
        var creatorRep = await _representativeRepository.GetByIdAsync(new CitizenId(vesselVisit.CreatedBy));
        var creatorOrgId = creatorRep?.ShippingAgentOrganizationId;
        if (creatorRep == null || creatorOrgId == null || !creatorOrgId.Equals(repOrgId))
            throw new ForbiddenException("You do not have permission to submit this vessel visit.");

        vesselVisit.Submit();
        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> Approve(int id, ApproveVesselVisitDto dto, UserId userId)
    {
        dto.Validate();

        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        // Get officer ID from the authenticated user
        var officerId = await GetOfficerIdFromUser(userId);

        await ValidateDockAvailability(dto.DockId, vesselVisit.EstimatedArrival, vesselVisit.EstimatedDeparture, id);

        vesselVisit.Approve(officerId, dto.DockId);
        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> Reject(int id, RejectVesselVisitDto dto, UserId userId)
    {
        dto.Validate();

        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        // Get officer ID from the authenticated user
        var officerId = await GetOfficerIdFromUser(userId);

        vesselVisit.Reject(officerId, dto.RejectionReason);
        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<List<VesselVisitDecisionDto>> GetDecisionLog(int vesselVisitId)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        return vesselVisit.DecisionLog.Select(MapDecisionToDto).ToList();
    }

    public async Task<VesselVisitDto> AddCargoManifest(int vesselVisitId, CreateCargoManifestDto dto, UserId userId)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        var representative = await _representativeRepository.GetByUserIdAsync(userId);
        var repOrgId = representative?.ShippingAgentOrganizationId;
        if (representative == null || repOrgId == null)
            throw new ForbiddenException("You do not have permission to modify this vessel visit.");
        
        // Check if the vessel visit creator is from the same organization
        var creatorRep = await _representativeRepository.GetByIdAsync(new CitizenId(vesselVisit.CreatedBy));
        var creatorOrgId = creatorRep?.ShippingAgentOrganizationId;
        if (creatorRep == null || creatorOrgId == null || !creatorOrgId.Equals(repOrgId))
            throw new ForbiddenException("You do not have permission to modify this vessel visit.");

        var manifest = new CargoManifest(dto.ManifestType);

        foreach (var containerDto in dto.Containers)
        {
            var container = new Container(
                new ContainerID(containerDto.ContainerID),
                containerDto.CargoDescription,
                containerDto.CargoType,
                containerDto.Bay,
                containerDto.Row,
                containerDto.Tier);
            
            manifest.AddContainer(container);
        }
        
        vesselVisit.AddCargoManifest(manifest);
        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> RemoveCargoManifest(int vesselVisitId, ManifestType manifestType, UserId userId)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        var representative = await _representativeRepository.GetByUserIdAsync(userId);
        var repOrgId = representative?.ShippingAgentOrganizationId;
        if (representative == null || repOrgId == null)
            throw new ForbiddenException("You do not have permission to modify this vessel visit.");
        
        // Check if the vessel visit creator is from the same organization
        var creatorRep = await _representativeRepository.GetByIdAsync(new CitizenId(vesselVisit.CreatedBy));
        var creatorOrgId = creatorRep?.ShippingAgentOrganizationId;
        if (creatorRep == null || creatorOrgId == null || !creatorOrgId.Equals(repOrgId))
            throw new ForbiddenException("You do not have permission to modify this vessel visit.");

        vesselVisit.RemoveCargoManifest(manifestType);
        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> AddCrewMembers(int vesselVisitId, List<CreateCrewMemberDto> crewMembers, UserId userId)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        var representative = await _representativeRepository.GetByUserIdAsync(userId);
        var repOrgId = representative?.ShippingAgentOrganizationId;
        if (representative == null || repOrgId == null)
            throw new ForbiddenException("You do not have permission to modify this vessel visit.");
        
        // Check if the vessel visit creator is from the same organization
        var creatorRep = await _representativeRepository.GetByIdAsync(new CitizenId(vesselVisit.CreatedBy));
        var creatorOrgId = creatorRep?.ShippingAgentOrganizationId;
        if (creatorRep == null || creatorOrgId == null || !creatorOrgId.Equals(repOrgId))
            throw new ForbiddenException("You do not have permission to modify this vessel visit.");

        foreach (var crewDto in crewMembers)
        {
            vesselVisit.AddCrewMember(
                crewDto.Name,
                new CitizenID(crewDto.CitizenID),
                crewDto.Nationality);
        }

        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> UpdateOperationalStatus(int vesselVisitId, UpdateOperationalStatusDto dto, UserId userId)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        // Only approved vessels can have operational status updates
        if (vesselVisit.Status != VesselVisitStatus.Approved)
            throw new BadRequestHttpException("Only approved vessel visits can have operational status updates.");

        vesselVisit.UpdateOperationalStatus(dto.OperationalStatus);
        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    private async Task<List<VesselVisitDto>> FilterByRole(List<Domain.VesselVisit.VesselVisit> vesselVisits, UserId userId, Role userRole)
    {
        if (userRole == Role.Administrator || userRole == Role.PortAuthorityOfficer)
        {
            // Admin and Port Officers can see all
            return vesselVisits.Select(MapToDto).ToList();
        }
        
        if (userRole == Role.ShippingAgent)
        {
            // Shipping agents can see all vessel visits from their organization
            var representative = await _representativeRepository.GetByUserIdAsync(userId);
            var repOrgId = representative?.ShippingAgentOrganizationId;
            if (representative == null || repOrgId == null)
                return new List<VesselVisitDto>();
            
            // Get all representatives from the same organization
            var allRepresentatives = await _representativeRepository.GetAllAsync();
            var organizationRepIds = allRepresentatives
                .Where(r => {
                    var orgId = r.ShippingAgentOrganizationId;
                    return orgId != null && orgId.Equals(repOrgId);
                })
                .Select(r => r.Id.AsInt())
                .ToHashSet();
            
            var filtered = vesselVisits.Where(vv => organizationRepIds.Contains(vv.CreatedBy)).ToList();
            return filtered.Select(MapToDto).ToList();
        }
        
        // No permission
        return new List<VesselVisitDto>();
    }

    private async Task ValidateAccess(Domain.VesselVisit.VesselVisit vesselVisit, UserId userId, Role userRole)
    {
        if (userRole == Role.Administrator || userRole == Role.PortAuthorityOfficer)
        {
            return; // Full access
        }
        
        if (userRole == Role.ShippingAgent)
        {
            var representative = await _representativeRepository.GetByUserIdAsync(userId);
            var repOrgId = representative?.ShippingAgentOrganizationId;
            if (representative == null || repOrgId == null)
            {
                throw new ForbiddenException("You do not have permission to access this vessel visit.");
            }
            
            // Check if the vessel visit creator is from the same organization
            var creatorRep = await _representativeRepository.GetByIdAsync(new CitizenId(vesselVisit.CreatedBy));
            var creatorOrgId = creatorRep?.ShippingAgentOrganizationId;
            if (creatorRep == null || creatorOrgId == null || !creatorOrgId.Equals(repOrgId))
            {
                throw new ForbiddenException("You do not have permission to access this vessel visit.");
            }
            return;
        }
        
        throw new ForbiddenException("You do not have permission to access vessel visits.");
    }

    private async Task ValidatePortAuthorityOfficer(int officerId)
    {
        var officer = await _staffMemberRepository.FindByIdAsync(new Domain.Staff.StaffMemberId(officerId.ToString()));
        
        if (officer == null)
            throw new NotFoundHttpException($"Staff member with ID {officerId} not found.");
        
        if (officer.Status == StaffStatus.INACTIVE)
            throw new BadRequestHttpException($"Staff member with ID {officerId} is inactive.");
        
        if (officer.Qualifications == null || !officer.Qualifications.Contains(PORT_AUTHORITY_OFFICER_QUALIFICATION))
            throw new BadRequestHttpException($"Staff member with ID {officerId} is not a Port Authority Officer.");
    }

    private async Task<int> GetOfficerIdFromUser(UserId userId)
    {
        // Get the user to retrieve their email
        var user = await _userRepository.GetByIdAsync(userId);
        if (user == null)
            throw new ForbiddenException("User not found.");
        
        // Try to find the staff member by matching email
        // Note: The controller already validates that the user has PortAuthorityOfficer or Administrator role
        var officer = await _staffMemberRepository.FindByEmailAsync(new Domain.Shared.Email(user.Email));
        
        // If no staff member profile exists, generate a stable integer ID from the UserId GUID
        // This allows Port Authority Officers to perform operations even without a dedicated Staff Member profile
        if (officer == null)
        {
            // Convert UserId GUID to a stable integer hash for logging purposes
            var userIdString = userId.AsString();
            return Math.Abs(userIdString.GetHashCode());
        }
        
        // If staff member exists, validate it's active
        if (officer.Status == StaffStatus.INACTIVE)
            throw new BadRequestHttpException("Your staff member profile is inactive. Please contact an administrator.");
        
        // Parse the StaffMemberId to get the integer ID
        var idString = officer.Id.AsString();
        if (!int.TryParse(idString, out var officerId))
        {
            // If the ID is not a direct integer, we might need to extract it differently
            // For now, we'll try to get just the numeric part
            var numericPart = new string(idString.Where(char.IsDigit).ToArray());
            if (!int.TryParse(numericPart, out officerId))
                throw new BadRequestHttpException("Unable to determine officer ID from staff member profile.");
        }
        
        return officerId;
    }

    private async Task ValidateDockAvailability(int dockId, DateTimeOffset estimatedArrival, DateTimeOffset estimatedDeparture, int currentVesselVisitId)
    {
        var dock = await _docksRepository.GetDockById(dockId);
        if (dock == null)
            throw new NotFoundHttpException($"Dock with ID {dockId} not found.");

        var allVesselVisits = await _vesselVisitRepository.GetAllAsync();
        var overlappingVisits = allVesselVisits
            .Where(vv => vv.Id.AsInt() != currentVesselVisitId
                         && vv.Status == VesselVisitStatus.Approved
                         && vv.AssignedDockId == dockId
                         && vv.EstimatedArrival < estimatedDeparture
                         && vv.EstimatedDeparture > estimatedArrival)
            .ToList();

        if (overlappingVisits.Any())
        {
            var conflictingVisit = overlappingVisits.First();
            throw new ConflictHttpException(
                $"Dock {dockId} is not available during the requested time window. " +
                $"It is already assigned to vessel visit {conflictingVisit.Id.AsInt()} " +
                $"from {conflictingVisit.EstimatedArrival:yyyy-MM-dd HH:mm} to {conflictingVisit.EstimatedDeparture:yyyy-MM-dd HH:mm}.");
        }
    }

    private static VesselVisitDto MapToDto(Domain.VesselVisit.VesselVisit vesselVisit)
    {
        return new VesselVisitDto(
            vesselVisit.Id.AsInt(),
            vesselVisit.ImoNumber,
            vesselVisit.EstimatedArrival,
            vesselVisit.EstimatedDeparture,
            vesselVisit.Status,
            vesselVisit.OperationalStatus,
            vesselVisit.AssignedDockId,
            vesselVisit.RejectionReason,
            vesselVisit.CrewMembers.Select(MapCrewMemberToDto).ToList(),
            vesselVisit.CargoManifests.Select(MapCargoManifestToDto).ToList(),
            vesselVisit.DecisionLog.Select(MapDecisionToDto).ToList(),
            vesselVisit.CreatedBy,
            vesselVisit.CreatedAt,
            vesselVisit.UpdatedAt);
    }

    private static CrewMemberDto MapCrewMemberToDto(CrewMember crewMember)
    {
        return new CrewMemberDto(
            crewMember.Name,
            crewMember.CitizenId.Value,
            crewMember.Nationality);
    }

    private static CargoManifestDto MapCargoManifestToDto(CargoManifest manifest)
    {
        return new CargoManifestDto(
            manifest.Id?.AsInt() ?? 0,
            manifest.ManifestType,
            manifest.Containers.Select(MapContainerToDto).ToList());
    }

    private static ContainerDto MapContainerToDto(Container container)
    {
        return new ContainerDto(
            container.ContainerID.Value,
            container.CargoDescription,
            container.CargoType,
            container.Bay,
            container.Row,
            container.Tier);
    }

    private static VesselVisitDecisionDto MapDecisionToDto(VesselVisitDecision decision)
    {
        return new VesselVisitDecisionDto(
            decision.Id?.AsInt() ?? 0,
            decision.DecisionType,
            decision.OfficerId,
            decision.AssignedDockId,
            decision.RejectionReason,
            decision.DecisionTimestamp);
    }

    // ========================================================================
    // US 4.3.3: Dock Rebalancing
    // ========================================================================

    public async Task<RebalanceDockResponseDto> GetDockRebalanceProposal(string date, UserId userId, string? authorizationHeader)
    {
        // Validate officer authorization
        var officerId = await GetOfficerIdFromUser(userId);

        // Validate date
        if (!DateTime.TryParse(date, out var targetDate))
            throw new BadRequestHttpException("Invalid date format. Use YYYY-MM-DD.");

        // Get all approved vessel visits for the target date
        var startOfDay = new DateTime(targetDate.Year, targetDate.Month, targetDate.Day, 0, 0, 0, DateTimeKind.Utc);
        var endOfDay = startOfDay.AddDays(1);
        
        var vesselVisits = await _vesselVisitRepository.GetByTimeAsync(startOfDay, endOfDay);
        var approvedVisits = vesselVisits
            .Where(vv => vv.Status == VesselVisitStatus.Approved && vv.AssignedDockId.HasValue)
            .ToList();

        if (!approvedVisits.Any())
            throw new BadRequestHttpException($"No approved vessel visits found for date {date}.");

        // Call Prolog scheduling service for rebalancing
        var prologResponse = await CallPrologRebalanceService(date, approvedVisits, authorizationHeader);
        
        return prologResponse;
    }

    public async Task<List<VesselVisitDto>> ApplyDockRebalance(ApplyRebalanceDto dto, UserId userId)
    {
        dto.Validate();
        
        // Validate officer authorization
        var officerId = await GetOfficerIdFromUser(userId);
        
        var updatedVisits = new List<VesselVisitDto>();
        
        foreach (var reassignment in dto.Reassignments)
        {
            var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(reassignment.VesselVisitId));
            if (vesselVisit == null)
            {
                throw new NotFoundHttpException($"Vessel visit with ID {reassignment.VesselVisitId} not found.");
            }

            if (vesselVisit.Status != VesselVisitStatus.Approved)
            {
                throw new BadRequestHttpException($"Vessel visit {reassignment.VesselVisitId} is not approved. Only approved visits can be rebalanced.");
            }

            if (vesselVisit.AssignedDockId != reassignment.OriginalDockId)
            {
                throw new ConflictHttpException($"Vessel visit {reassignment.VesselVisitId} is currently assigned to dock {vesselVisit.AssignedDockId}, not {reassignment.OriginalDockId}. The dock assignment may have changed.");
            }

            // Validate new dock exists
            var newDock = await _docksRepository.GetDockById(reassignment.NewDockId);
            if (newDock == null)
            {
                throw new NotFoundHttpException($"Dock with ID {reassignment.NewDockId} not found.");
            }

            // Check dock availability (skip conflict check with vessels being rebalanced)
            var rebalancedVesselIds = dto.Reassignments.Select(r => r.VesselVisitId).ToHashSet();
            await ValidateDockAvailabilityForRebalance(
                reassignment.NewDockId, 
                vesselVisit.EstimatedArrival, 
                vesselVisit.EstimatedDeparture,
                vesselVisit.Id.AsInt(),
                rebalancedVesselIds);

            // Apply the reassignment using domain method (need to add this to domain)
            vesselVisit.ReassignDock(officerId, reassignment.NewDockId, dto.Reason);
            
            // No need to call UpdateAsync - EF Core tracks changes automatically
            updatedVisits.Add(MapToDto(vesselVisit));
        }

        await _unitOfWork.CommitAsync();
        
        return updatedVisits;
    }

    private async Task ValidateDockAvailabilityForRebalance(
        int dockId, 
        DateTimeOffset estimatedArrival, 
        DateTimeOffset estimatedDeparture,
        int currentVesselVisitId,
        HashSet<int> rebalancedVesselIds)
    {
        var dock = await _docksRepository.GetDockById(dockId);
        if (dock == null)
            throw new NotFoundHttpException($"Dock with ID {dockId} not found.");

        var allVesselVisits = await _vesselVisitRepository.GetAllAsync();
        var overlappingVisits = allVesselVisits
            .Where(vv => vv.Id.AsInt() != currentVesselVisitId
                         && !rebalancedVesselIds.Contains(vv.Id.AsInt())  // Exclude other vessels being rebalanced
                         && vv.Status == VesselVisitStatus.Approved
                         && vv.AssignedDockId == dockId
                         && vv.EstimatedArrival < estimatedDeparture
                         && vv.EstimatedDeparture > estimatedArrival)
            .ToList();

        if (overlappingVisits.Any())
        {
            var conflictingVisit = overlappingVisits.First();
            throw new ConflictHttpException(
                $"Dock {dockId} is not available during the requested time window. " +
                $"It is already assigned to vessel visit {conflictingVisit.Id.AsInt()} " +
                $"from {conflictingVisit.EstimatedArrival:yyyy-MM-dd HH:mm} to {conflictingVisit.EstimatedDeparture:yyyy-MM-dd HH:mm}.");
        }
    }

    private async Task<RebalanceDockResponseDto> CallPrologRebalanceService(string date, List<Domain.VesselVisit.VesselVisit> vesselVisits, string? authorizationHeader)
    {
        using var httpClient = new HttpClient();
        
        var prologServiceUrl = Environment.GetEnvironmentVariable("PROLOG_SERVICE_URL") ?? "http://localhost:5182";
        
        // Add Authorization header if provided
        if (!string.IsNullOrEmpty(authorizationHeader))
        {
            httpClient.DefaultRequestHeaders.Add("Authorization", authorizationHeader);
        }
        
        // Prepare request payload with vessel details included
        var vesselVisitData = new List<object>();
        foreach (var vv in vesselVisits)
        {
            // Fetch vessel record to include physical characteristics
            var vesselRecord = await _vesselRecordRepository.GetByIdAsync(new Imo(vv.ImoNumber));
            
            vesselVisitData.Add(new
            {
                id = vv.Id.AsInt(),
                imoNumber = vv.ImoNumber,
                estimatedArrival = vv.EstimatedArrival.ToString("o"),
                estimatedDeparture = vv.EstimatedDeparture.ToString("o"),
                assignedDockId = vv.AssignedDockId,
                cargoManifests = vv.CargoManifests.Select(cm => new
                {
                    manifestType = (int)cm.ManifestType,
                    containers = cm.Containers.Select(c => new { id = c.ContainerID.Value }).ToList()
                }).ToList(),
                // Include vessel physical characteristics for Prolog rebalancing
                vesselLength = vesselRecord?.Measurements?.Length ?? 200.0,
                vesselDraft = vesselRecord?.Measurements?.Draft ?? 10.0,
                vesselType = vesselRecord?.VesselType?.Name ?? "CONTAINER_SHIP"
            });
        }

        var requestPayload = new
        {
            date = date,
            vesselVisits = vesselVisitData
        };

        var content = new StringContent(
            System.Text.Json.JsonSerializer.Serialize(requestPayload),
            System.Text.Encoding.UTF8,
            "application/json");

        try
        {
            var response = await httpClient.PostAsync($"{prologServiceUrl}/rebalance", content);
            
            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                throw new BadRequestHttpException($"Prolog service returned error: {errorContent}");
            }

            var responseContent = await response.Content.ReadAsStringAsync();
            var prologResponse = System.Text.Json.JsonSerializer.Deserialize<RebalanceDockResponseDto>(responseContent,
                new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });

            if (prologResponse == null)
                throw new BadRequestHttpException("Invalid response from Prolog service.");

            return prologResponse;
        }
        catch (HttpRequestException ex)
        {
            throw new BadRequestHttpException($"Failed to connect to Prolog scheduling service: {ex.Message}");
        }
    }
}


