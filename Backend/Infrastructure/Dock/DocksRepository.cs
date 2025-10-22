using Domain.Dock;
using Domain.Vessel;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Dock;

public class DocksRepository(ApplicationDbContext context) : IDocksRepository
{
    public async Task<List<Domain.Dock.Dock>> GetDocks()
    {
        return await context.Docks
            .Include(d => d.AllowedVesselTypes)
            .ToListAsync();
    }

    public async Task<Domain.Dock.Dock?> GetDockById(int id)
    {
        return await context.Docks
            .Include(d => d.AllowedVesselTypes)
            .FirstOrDefaultAsync(d => d.Id == id);
    }

    public async Task<List<Domain.Dock.Dock>> SearchDocks(string? nameOrLocation)
    {
        if (string.IsNullOrWhiteSpace(nameOrLocation))
            return await context.Docks
                .Include(d => d.AllowedVesselTypes)
                .ToListAsync();

        var searchTerm = nameOrLocation.ToLower();

        return await context.Docks
            .Include(d => d.AllowedVesselTypes)
            .Where(d =>
                (d.Name != null && d.Name.ToLower().Contains(searchTerm)) ||
                (d.Location != null && d.Location.Terminal.ToLower().Contains(searchTerm)) ||
                (d.Location != null && d.Location.Berth.ToLower().Contains(searchTerm)))
            .ToListAsync();
    }

    public async Task<List<Domain.Dock.Dock>> SearchDocksByVesselType(int vesselTypeId)
    {
        return await context.Docks
            .Include(d => d.AllowedVesselTypes)
            .Where(d => d.AllowedVesselTypes.Any(vt => vt.Id == new VesselTypeId(vesselTypeId)))
            .ToListAsync();
    }

    public async Task RegisterDock(Domain.Dock.Dock dock)
    {
        context.Docks.Add(dock);
        await context.SaveChangesAsync();
    }

    public async Task SaveChangesAsync()
    {
        await context.SaveChangesAsync();
    }

    public async Task<bool> DockExists(string name, DockLocation location)
    {
        return await context.Docks.AnyAsync(d => d.Name == name || (d.Location.Terminal == location.Terminal && d.Location.Berth == location.Berth));
    }

    public async Task<bool> DockExists(int id, string name, DockLocation location)
    {
        return await context.Docks.AnyAsync(d => d.Id != id && (d.Name == name || (d.Location.Terminal == location.Terminal && d.Location.Berth == location.Berth)));
    }
}