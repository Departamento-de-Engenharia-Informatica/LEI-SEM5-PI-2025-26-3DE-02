using Application.Dock.Dtos;
using Domain.Common;
using Domain.Dock;
using Domain.Vessel;
using DockEntity = Domain.Dock.Dock;

namespace Application.Dock;

public class DockService(IDocksRepository docksRepository, IVesselTypeRepository vesselTypeRepository) : IDockService
{
    public async Task<List<DockDto>> GetDocks()
    {
        var docks = await docksRepository.GetDocks();
        return docks.Select(MapToDto).ToList();
    }

    public async Task<DockDto> GetDockById(int id)
    {
        var result = await docksRepository.GetDockById(id);

        if (result == null) throw new NotFoundHttpException("Dock not found");
        
        return MapToDto(result);
    }

    public async Task<List<DockDto>> SearchDocks(string? nameOrLocation)
    {
        var docks = await docksRepository.SearchDocks(nameOrLocation);
        return docks.Select(MapToDto).ToList();
    }

    public async Task<List<DockDto>> SearchDocksByVesselType(int vesselTypeId)
    {
        var docks = await docksRepository.SearchDocksByVesselType(vesselTypeId);
        return docks.Select(MapToDto).ToList();
    }

    public async Task<DockDto?> RegisterDock(CreateDockDto newDock)
    {
        var location = new DockLocation(newDock.Terminal, newDock.Berth, newDock.X, newDock.Y, newDock.Z, newDock.Rotation);
        var exists = await docksRepository.DockExists(newDock.Name, location);
        if (exists) throw new ConflictHttpException("Dock with the same name or location already exists");

        // Fetch vessel types by IDs
        var vesselTypes = new List<VesselType>();
        if (newDock.AllowedVesselTypeIds != null && newDock.AllowedVesselTypeIds.Any())
        {
            foreach (var vesselTypeId in newDock.AllowedVesselTypeIds)
            {
                var vesselType = await vesselTypeRepository.GetByIdAsync(new VesselTypeId(vesselTypeId));
                if (vesselType != null)
                {
                    vesselTypes.Add(vesselType);
                }
            }
        }

        var dock = new DockEntity(
            newDock.Name,
            location,
            newDock.Length,
            newDock.Depth,
            newDock.MaxDraft,
            newDock.NumberOfSTSCranes,
            vesselTypes);

        await docksRepository.RegisterDock(dock);

        return MapToDto(dock);
    }

    public async Task<DockDto?> UpdateDock(int id, UpdateDockDto dto)
    {
        var dock = await docksRepository.GetDockById(id);
        if (dock is null) throw new NotFoundHttpException("Dock not found");
        
        var location = new DockLocation(dto.Terminal, dto.Berth, dto.X, dto.Y, dto.Z, dto.Rotation);
        var exists = await docksRepository.DockExists(id, dto.Name, location);
        if (exists) throw new ConflictHttpException("Dock with the same name or location already exists");

        // Fetch vessel types by IDs if provided
        var vesselTypes = new List<VesselType>();
        if (dto.AllowedVesselTypeIds != null && dto.AllowedVesselTypeIds.Any())
        {
            foreach (var vesselTypeId in dto.AllowedVesselTypeIds)
            {
                var vesselType = await vesselTypeRepository.GetByIdAsync(new VesselTypeId(vesselTypeId));
                if (vesselType != null)
                {
                    vesselTypes.Add(vesselType);
                }
                else
                {
                    throw new NotFoundHttpException($"Vessel type with ID {vesselTypeId} not found");
                }
            }
        }

        // Update dock - this will validate vessel type compatibility with dimensions
        dock.Update(
            dto.Name,
            location,
            dto.Length,
            dto.Depth,
            dto.MaxDraft,
            dto.NumberOfSTSCranes,
            vesselTypes);

        await docksRepository.SaveChangesAsync();

        return MapToDto(dock);
    }

    private static DockDto MapToDto(DockEntity dock)
    {
        return new DockDto(
            dock.Id,
            dock.Name,
            dock.Location.Terminal,
            dock.Location.Berth,
            dock.Length,
            dock.Depth,
            dock.MaxDraft,
            dock.NumberOfSTSCranes,
            dock.Location.X,
            dock.Location.Y,
            dock.Location.Z,
            dock.Location.Rotation,
            dock.AllowedVesselTypes.Select(vt => vt.Id.AsInt()).ToList());
    }
}