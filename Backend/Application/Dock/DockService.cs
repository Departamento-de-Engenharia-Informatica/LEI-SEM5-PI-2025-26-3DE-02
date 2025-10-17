using Application.Dock.Dtos;
using Domain.Common;
using Domain.Dock;
using Domain.Vessel;
using DockEntity = Domain.Dock.Dock;

namespace Application.Dock;

public class DockService(IDocksRepository docksRepository, IVesselTypeRepository vesselTypeRepository) : IDockService
{
    public async Task<List<DockEntity>> GetDocks()
    {
        return await docksRepository.GetDocks();
    }

    public async Task<DockEntity> GetDockById(int id)
    {
        var result = await docksRepository.GetDockById(id);

        return result ?? throw new NotFoundHttpException("Dock not found");
    }

    public async Task<List<DockEntity>> SearchDocks(string? nameOrLocation)
    {
        return await docksRepository.SearchDocks(nameOrLocation);
    }

    public async Task<List<DockEntity>> SearchDocksByVesselType(int vesselTypeId)
    {
        return await docksRepository.SearchDocksByVesselType(vesselTypeId);
    }

    public async Task<DockEntity?> RegisterDock(CreateDockDto newDock)
    {
        var location = new DockLocation(newDock.Terminal, newDock.Berth, newDock.X, newDock.Y, newDock.Z);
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

        return dock;
    }

    public async Task<DockDto?> UpdateDock(int id, UpdateDockDto dto)
    {
        var dock = await docksRepository.GetDockById(id);
        if (dock is null) throw new NotFoundHttpException("Dock not found");
        
        var location = new DockLocation(dto.Terminal, dto.Berth, dto.X, dto.Y, dto.Z);
        var exists = await docksRepository.DockExists(id, dto.Name, location);
        if (exists) throw new ConflictHttpException("Dock with the same name or location already exists");

        dock.Update(
            dto.Name,
            location,
            dto.Length,
            dto.Depth,
            dto.MaxDraft,
            dto.NumberOfSTSCranes,
            dock.AllowedVesselTypes);

        await docksRepository.SaveChangesAsync();

        return new DockDto(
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
            dock.AllowedVesselTypes.Select(vt => vt.Id.AsInt()).ToList());
    }
}