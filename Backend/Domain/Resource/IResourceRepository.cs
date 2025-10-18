using Domain.Shared;

namespace Domain.Resource;

public interface IResourceRepository : IRepository<Resource, ResourceId>
{
    Task<Resource?> FindByCodeAsync(ResourceCode code);
    Task<IEnumerable<Resource>> FindAllAsync(ResourceFilter filter);
    Task<bool> ExistsAsync(ResourceCode code);
}

public class ResourceFilter
{
    public string? Code { get; set; }
    public string? Description { get; set; }
    public ResourceKind? Kind { get; set; }
    public ResourceStatus? Status { get; set; }
    public string? AssignedArea { get; set; }
}
