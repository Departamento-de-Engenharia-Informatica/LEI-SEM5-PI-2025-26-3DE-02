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
        var exists = await docksRepository.DockExists(newDock.Name, newDock.Location);
        if (exists) throw new ConflictHttpException("Dock with the same name or location already exists");

        // Fetch vessel types by IDs
        var vesselTypes = new List<VesselType>();
        if (newDock.AllowedVesselTypeIds != null && newDock.AllowedVesselTypeIds.Any())
        {
            foreach (var vesselTypeId in newDock.AllowedVesselTypeIds)
            {
                var vesselType = await vesselTypeRepository.GetVesselTypeById(vesselTypeId);
                if (vesselType != null)
                {
                    vesselTypes.Add(vesselType);
                }
            }
        }

        var dock = new DockEntity(
            newDock.Name,
            newDock.Location,
            newDock.Length,
            newDock.Depth,
            newDock.MaxDraft,
            vesselTypes);

        await docksRepository.RegisterDock(dock);

        return dock;
    }

    public async Task<DockDto?> UpdateDock(int id, UpdateDockDto dto)
    {
        var dock = await docksRepository.GetDockById(id);
        if (dock is null) throw new NotFoundHttpException("Dock not found");
        
        var exists = await docksRepository.DockExists(id, dto.Name, dto.Location);
        if (exists) throw new ConflictHttpException("Dock with the same name or location already exists");

        dock.Update(
            dto.Name,
            dto.Location,
            dto.Length,
            dto.Depth,
            dto.MaxDraft,
            dock.AllowedVesselTypes);

        await docksRepository.SaveChangesAsync();

        return new DockDto(
            dock.Name,
            dock.Location,
            dock.Length,
            dock.Depth,
            dock.MaxDraft,
            dock.AllowedVesselTypes.Select(vt => vt.Id).ToList());
    }
}