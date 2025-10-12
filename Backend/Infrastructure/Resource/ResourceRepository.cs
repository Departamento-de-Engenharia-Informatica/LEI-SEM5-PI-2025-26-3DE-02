using Domain.Resource;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Resource;

public class ResourceRepository : IResourceRepository
{
    private readonly ApplicationDbContext _context;

    public ResourceRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task SaveAsync(Domain.Resource.Resource resource)
    {
        _context.Resources.Add(resource);
        await _context.SaveChangesAsync();
    }

    public async Task<Domain.Resource.Resource?> FindByIdAsync(int id)
    {
        return await _context.Resources.FindAsync(id);
    }

    public async Task<Domain.Resource.Resource?> FindByCodeAsync(ResourceCode code)
    {
        return await _context.Resources
            .FirstOrDefaultAsync(r => r.Code.Value == code.Value);
    }

    public async Task<IEnumerable<Domain.Resource.Resource>> FindAllAsync(ResourceFilter filter)
    {
        var query = _context.Resources.AsQueryable();

        if (!string.IsNullOrWhiteSpace(filter.Code))
            query = query.Where(r => r.Code.Value.Contains(filter.Code));

        if (!string.IsNullOrWhiteSpace(filter.Description))
            query = query.Where(r => r.Description.Contains(filter.Description));

        if (filter.Kind.HasValue)
            query = query.Where(r => r.Kind == filter.Kind.Value);

        if (filter.Status.HasValue)
            query = query.Where(r => r.Status == filter.Status.Value);

        if (!string.IsNullOrWhiteSpace(filter.AssignedArea))
            query = query.Where(r => r.AssignedArea != null && r.AssignedArea.Contains(filter.AssignedArea));

        return await query.ToListAsync();
    }

    public async Task UpdateAsync(Domain.Resource.Resource resource)
    {
        _context.Resources.Update(resource);
        await _context.SaveChangesAsync();
    }

    public async Task<bool> ExistsAsync(ResourceCode code)
    {
        return await _context.Resources.AnyAsync(r => r.Code.Value == code.Value);
    }
}
