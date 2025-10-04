using Application.Dock.Dtos;
using DockEntity = Domain.Dock.Dock;

namespace Application.Dock;

public interface IDockService
{
    Task<List<DockEntity>> GetDocks();
    Task<DockEntity> GetDockById(int id);
    Task<List<DockEntity>> SearchDocks(string? nameOrLocation);
    Task<List<DockEntity>> SearchDocksByVesselType(int vesselTypeId);
    Task<DockEntity?> RegisterDock(CreateDockDto newDock);
    Task<DockDto?> UpdateDock(int id, UpdateDockDto dto);
}
