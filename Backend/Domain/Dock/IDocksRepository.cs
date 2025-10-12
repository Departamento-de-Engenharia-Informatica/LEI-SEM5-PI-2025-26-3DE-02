namespace Domain.Dock;

public interface IDocksRepository
{
    Task<List<Dock>> GetDocks();
    Task<Dock?> GetDockById(int id);
    Task<List<Dock>> SearchDocks(string? nameOrLocation);
    Task<List<Dock>> SearchDocksByVesselType(int vesselTypeId);
    Task RegisterDock(Dock dock);
    Task SaveChangesAsync();
    Task<bool> DockExists(string name, DockLocation location);
    Task<bool> DockExists(int id, string name, DockLocation location);
}
