using Application.VesselVisit.Dtos;
using Domain.Common;
using Domain.VesselVisit;
using Domain.Vessel;
using Domain.Shared;
using Domain.Staff;
using Domain.Dock;
using Domain.ShippingAgent;

namespace Application.VesselVisit;

public class VesselVisitService : IVesselVisitService
{
    private readonly IVesselVisitRepository _vesselVisitRepository;
    private readonly IVesselRecordRepository _vesselRecordRepository;
    private readonly IStaffMemberRepository _staffMemberRepository;
    private readonly IDocksRepository _docksRepository;
    private readonly IRepresentativeRepository _representativeRepository;
    private readonly IUnitOfWork _unitOfWork;

    private const string PORT_AUTHORITY_OFFICER_QUALIFICATION = "PAO";

    public VesselVisitService(
        IVesselVisitRepository vesselVisitRepository,
        IVesselRecordRepository vesselRecordRepository,
        IStaffMemberRepository staffMemberRepository,
        IDocksRepository docksRepository,
        IRepresentativeRepository representativeRepository,
        IUnitOfWork unitOfWork)
    {
        _vesselVisitRepository = vesselVisitRepository;
        _vesselRecordRepository = vesselRecordRepository;
        _staffMemberRepository = staffMemberRepository;
        _docksRepository = docksRepository;
        _representativeRepository = representativeRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<List<VesselVisitDto>> GetAll()
    {
        var vesselVisits = await _vesselVisitRepository.GetAllAsync();
        return vesselVisits.Select(MapToDto).ToList();
    }

    public async Task<VesselVisitDto> GetById(int id)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        return MapToDto(vesselVisit);
    }

    public async Task<List<VesselVisitDto>> GetByImoNumber(string imoNumber)
    {
        var vesselVisits = await _vesselVisitRepository.GetByImoNumberAsync(imoNumber);
        return vesselVisits.Select(MapToDto).ToList();
    }

    public async Task<List<VesselVisitDto>> GetByStatus(VesselVisitStatus status)
    {
        var vesselVisits = await _vesselVisitRepository.GetByStatusAsync(status);
        return vesselVisits.Select(MapToDto).ToList();
    }

    public async Task<List<VesselVisitDto>> GetByRepresentative(int representativeId)
    {
        var vesselVisits = await _vesselVisitRepository.GetByRepresentativeAsync(representativeId);
        return vesselVisits.Select(MapToDto).ToList();
    }
    
    public async Task<List<VesselVisitDto>> GetByRepresentativeOrganization(CitizenId representativeId)
    {
        var vesselVisits = await _vesselVisitRepository.GetByRepresentativeOrganizationAsync(representativeId);
        return vesselVisits.Select(MapToDto).ToList();
    }
    
    public async Task<List<VesselVisitDto>> GetByTime(DateTime from, DateTime to)
    {
        var vesselVisits = await _vesselVisitRepository.GetByTimeAsync(from, to);
        return vesselVisits.Select(MapToDto).ToList();
    }

    public async Task<VesselVisitDto> Create(CreateVesselVisitDto dto, int createdBy)
    {
        dto.Validate();
        
        // Validate representative exists and is active
        var representative = await _representativeRepository.GetByIdAsync(new CitizenId(dto.ShippingAgentRepresentativeId));
        if (representative == null)
            throw new NotFoundHttpException($"Shipping agent representative with ID '{dto.ShippingAgentRepresentativeId}' not found.");
        
        if (representative.Status == RepresentativeStatus.Inactive)
            throw new BadRequestHttpException($"Shipping agent representative with ID '{dto.ShippingAgentRepresentativeId}' is inactive.");
        
        var vessel = await _vesselRecordRepository.GetByIdAsync(new Imo(dto.ImoNumber));
        if (vessel == null)
            throw new NotFoundHttpException($"Vessel with IMO '{dto.ImoNumber}' not found.");
        
        var vesselVisit = new Domain.VesselVisit.VesselVisit(
            dto.ImoNumber,
            dto.EstimatedArrival,
            dto.EstimatedDeparture,
            dto.ShippingAgentRepresentativeId);
        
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

    public async Task<VesselVisitDto> Update(int id, UpdateVesselVisitDto dto, int representativeId)
    {
        dto.Validate();

        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        if (vesselVisit.CreatedBy != representativeId)
            throw new BadRequestHttpException("Representative does not have permission to modify this vessel visit.");

        vesselVisit.UpdateEstimatedTimes(dto.EstimatedArrival, dto.EstimatedDeparture);

        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> Submit(int id, int representativeId)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        if (vesselVisit.CreatedBy != representativeId)
            throw new BadRequestHttpException("Representative does not have permission to submit this vessel visit.");

        vesselVisit.Submit();
        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> Approve(int id, ApproveVesselVisitDto dto)
    {
        dto.Validate();

        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        await ValidatePortAuthorityOfficer(dto.OfficerId);

        await ValidateDockAvailability(dto.DockId, vesselVisit.EstimatedArrival, vesselVisit.EstimatedDeparture, id);

        vesselVisit.Approve(dto.OfficerId, dto.DockId);
        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> Reject(int id, RejectVesselVisitDto dto)
    {
        dto.Validate();

        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        await ValidatePortAuthorityOfficer(dto.OfficerId);

        vesselVisit.Reject(dto.OfficerId, dto.RejectionReason);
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

    public async Task<VesselVisitDto> AddCargoManifest(int vesselVisitId, CreateCargoManifestDto dto, int representativeId)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        if (vesselVisit.CreatedBy != representativeId)
            throw new BadRequestHttpException("Representative does not have permission to modify this vessel visit.");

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

    public async Task<VesselVisitDto> RemoveCargoManifest(int vesselVisitId, ManifestType manifestType, int representativeId)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        if (vesselVisit.CreatedBy != representativeId)
            throw new BadRequestHttpException("Representative does not have permission to modify this vessel visit.");

        vesselVisit.RemoveCargoManifest(manifestType);
        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> AddCrewMembers(int vesselVisitId, List<CreateCrewMemberDto> crewMembers, int representativeId)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        if (vesselVisit.CreatedBy != representativeId)
            throw new BadRequestHttpException("Representative does not have permission to modify this vessel visit.");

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
}
