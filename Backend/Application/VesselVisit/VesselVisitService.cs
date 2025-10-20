using Application.VesselVisit.Dtos;
using Domain.Common;
using Domain.VesselVisit;
using Domain.Vessel;
using Domain.Shared;

namespace Application.VesselVisit;

public class VesselVisitService : IVesselVisitService
{
    private readonly IVesselVisitRepository _vesselVisitRepository;
    private readonly IVesselRecordRepository _vesselRecordRepository;
    private readonly IUnitOfWork _unitOfWork;

    public VesselVisitService(
        IVesselVisitRepository vesselVisitRepository,
        IVesselRecordRepository vesselRecordRepository,
        IUnitOfWork unitOfWork)
    {
        _vesselVisitRepository = vesselVisitRepository;
        _vesselRecordRepository = vesselRecordRepository;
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
    
    public async Task<List<VesselVisitDto>> GetByTime(DateTime from, DateTime to)
    {
        var vesselVisits = await _vesselVisitRepository.GetByTimeAsync(from, to);
        return vesselVisits.Select(MapToDto).ToList();
    }

    public async Task<VesselVisitDto> Create(CreateVesselVisitDto dto, int createdBy)
    {
        dto.Validate();
        
        // Verify that the vessel exists
        var vessel = await _vesselRecordRepository.GetByIdAsync(new Imo(dto.ImoNumber));
        if (vessel == null)
            throw new NotFoundHttpException($"Vessel with IMO '{dto.ImoNumber}' not found.");
        
        var vesselVisit = new Domain.VesselVisit.VesselVisit(
            dto.ImoNumber,
            dto.EstimatedArrival,
            dto.EstimatedDeparture,
            createdBy);
        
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

        // Add crew members if provided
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

    public async Task<VesselVisitDto> Update(int id, UpdateVesselVisitDto dto)
    {
        dto.Validate();

        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");
        
        vesselVisit.UpdateEstimatedTimes(dto.EstimatedArrival, dto.EstimatedDeparture);

        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> Submit(int id)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(id));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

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

        // TODO: Validate that the officer exists and is a Port Authority Officer
        // TODO: Validate that the dock exists and is available during the vessel's arrival/departure window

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

        // TODO: Validate that the officer exists and is a Port Authority Officer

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

    public async Task<VesselVisitDto> AddCargoManifest(int vesselVisitId, CreateCargoManifestDto dto)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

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

    public async Task<VesselVisitDto> RemoveCargoManifest(int vesselVisitId, ManifestType manifestType)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        vesselVisit.RemoveCargoManifest(manifestType);
        await _unitOfWork.CommitAsync();
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> AddCrewMembers(int vesselVisitId, List<CreateCrewMemberDto> crewMembers)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(new VesselVisitId(vesselVisitId));
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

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
            manifest.Id.AsInt(),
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
            decision.Id.AsInt(),
            decision.DecisionType,
            decision.OfficerId,
            decision.AssignedDockId,
            decision.RejectionReason,
            decision.DecisionTimestamp);
    }
}
