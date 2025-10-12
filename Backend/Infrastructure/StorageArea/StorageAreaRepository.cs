using Domain.StorageArea;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.StorageArea;

public class StorageAreaRepository(ApplicationDbContext context) : IStorageAreaRepository
{
    public async Task<List<Domain.StorageArea.StorageArea>> GetAllStorageAreas()
    {
        return await context.StorageAreas.ToListAsync();
    }

    public async Task<Domain.StorageArea.StorageArea?> GetStorageAreaById(Guid id)
    {
        return await context.StorageAreas.FindAsync(id);
    }

    public async Task<List<Domain.StorageArea.StorageArea>> SearchStorageAreas(string? location, StorageAreaType? type)
    {
        var query = context.StorageAreas.AsQueryable();

        if (!string.IsNullOrWhiteSpace(location))
        {
            var searchTerm = location.ToLower();
            query = query.Where(sa => sa.Location.ToLower().Contains(searchTerm));
        }

        if (type.HasValue)
        {
            query = query.Where(sa => sa.Type == type.Value);
        }

        return await query.ToListAsync();
    }

    public async Task RegisterStorageArea(Domain.StorageArea.StorageArea storageArea)
    {
        context.StorageAreas.Add(storageArea);
        await context.SaveChangesAsync();
    }

    public async Task SaveChangesAsync()
    {
        await context.SaveChangesAsync();
    }

    public async Task<bool> DockExists(int dockId)
    {
        return await context.Docks.AnyAsync(d => d.Id == dockId);
    }

    public async Task<List<int>> ValidateDockIds(List<int> dockIds)
    {
        var existingDockIds = await context.Docks
            .Where(d => dockIds.Contains(d.Id))
            .Select(d => d.Id)
            .ToListAsync();

        return dockIds.Except(existingDockIds).ToList();
    }
}
