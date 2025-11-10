using Application.Dock.Dtos;

namespace Application.Dock;

public interface IDockService
{
    Task<List<DockDto>> GetDocks();
    Task<DockDto> GetDockById(int id);
    Task<List<DockDto>> SearchDocks(string? nameOrLocation);
    Task<List<DockDto>> SearchDocksByVesselType(int vesselTypeId);
    Task<DockDto?> RegisterDock(CreateDockDto newDock);
    Task<DockDto?> UpdateDock(int id, UpdateDockDto dto);
}
