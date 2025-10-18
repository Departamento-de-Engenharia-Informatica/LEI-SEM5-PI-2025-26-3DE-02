using Domain.Resource;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Resource;

public class ResourceRepository(ApplicationDbContext context)
    : BaseRepository<Domain.Resource.Resource, ResourceId>(context.Resources), IResourceRepository
{
    private readonly ApplicationDbContext _context = context ?? throw new ArgumentNullException(nameof(context));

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

    public async Task<bool> ExistsAsync(ResourceCode code)
    {
        return await _context.Resources.AnyAsync(r => r.Code.Value == code.Value);
    }
}
