using Application.VesselVisit.Dtos;
using Domain.Common;
using Domain.VesselVisit;
using Domain.Vessel;

namespace Application.VesselVisit;

public class VesselVisitService : IVesselVisitService
{
    private readonly IVesselVisitRepository _vesselVisitRepository;

    public VesselVisitService(
        IVesselVisitRepository vesselVisitRepository)
    {
        _vesselVisitRepository = vesselVisitRepository;
    }

    public async Task<List<VesselVisitDto>> GetAll()
    {
        var vesselVisits = await _vesselVisitRepository.GetAllAsync();
        return vesselVisits.Select(MapToDto).ToList();
    }

    public async Task<VesselVisitDto> GetById(int id)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(id);
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        return MapToDto(vesselVisit);
    }

    public async Task<List<VesselVisitDto>> GetByVesselId(int vesselId)
    {
        var vesselVisits = await _vesselVisitRepository.GetByVesselIdAsync(vesselId);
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

    public async Task<VesselVisitDto> Create(CreateVesselVisitDto dto, int createdBy)
    {
        dto.Validate();
        
        var vesselVisit = new Domain.VesselVisit.VesselVisit(
            dto.VesselId,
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
        return MapToDto(savedVesselVisit);
    }

    public async Task<VesselVisitDto> Update(int id, UpdateVesselVisitDto dto)
    {
        dto.Validate();

        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(id);
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");
        
        vesselVisit.UpdateEstimatedTimes(dto.EstimatedArrival, dto.EstimatedDeparture);

        await _vesselVisitRepository.UpdateAsync(vesselVisit);
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> Submit(int id)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(id);
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        vesselVisit.Submit();
        await _vesselVisitRepository.UpdateAsync(vesselVisit);
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> Approve(int id)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(id);
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        vesselVisit.Approve();
        await _vesselVisitRepository.UpdateAsync(vesselVisit);
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> Reject(int id)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(id);
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {id} not found.");

        vesselVisit.Reject();
        await _vesselVisitRepository.UpdateAsync(vesselVisit);
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> AddCargoManifest(int vesselVisitId, CreateCargoManifestDto dto)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(vesselVisitId);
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
        await _vesselVisitRepository.UpdateAsync(vesselVisit);
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> RemoveCargoManifest(int vesselVisitId, ManifestType manifestType)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(vesselVisitId);
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        vesselVisit.RemoveCargoManifest(manifestType);
        await _vesselVisitRepository.UpdateAsync(vesselVisit);
        return MapToDto(vesselVisit);
    }

    public async Task<VesselVisitDto> AddCrewMembers(int vesselVisitId, List<CreateCrewMemberDto> crewMembers)
    {
        var vesselVisit = await _vesselVisitRepository.GetByIdAsync(vesselVisitId);
        if (vesselVisit == null)
            throw new NotFoundHttpException($"Vessel visit with ID {vesselVisitId} not found.");

        foreach (var crewDto in crewMembers)
        {
            vesselVisit.AddCrewMember(
                crewDto.Name,
                new CitizenID(crewDto.CitizenID),
                crewDto.Nationality);
        }

        await _vesselVisitRepository.UpdateAsync(vesselVisit);
        return MapToDto(vesselVisit);
    }

    private static VesselVisitDto MapToDto(Domain.VesselVisit.VesselVisit vesselVisit)
    {
        return new VesselVisitDto(
            vesselVisit.Id,
            vesselVisit.VesselId,
            vesselVisit.EstimatedArrival,
            vesselVisit.EstimatedDeparture,
            vesselVisit.Status,
            vesselVisit.CrewMembers.Select(MapCrewMemberToDto).ToList(),
            vesselVisit.CargoManifests.Select(MapCargoManifestToDto).ToList(),
            vesselVisit.CreatedBy,
            vesselVisit.CreatedAt,
            vesselVisit.UpdatedAt);
    }

    private static CrewMemberDto MapCrewMemberToDto(CrewMember crewMember)
    {
        return new CrewMemberDto(
            crewMember.Name,
            crewMember.CitizenID.Value,
            crewMember.nationality);
    }

    private static CargoManifestDto MapCargoManifestToDto(CargoManifest manifest)
    {
        return new CargoManifestDto(
            manifest.Id,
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
}
