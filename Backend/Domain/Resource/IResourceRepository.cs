namespace Domain.Resource;

public interface IResourceRepository
{
    Task SaveAsync(Resource resource);
    Task<Resource?> FindByIdAsync(int id);
    Task<Resource?> FindByCodeAsync(ResourceCode code);
    Task<IEnumerable<Resource>> FindAllAsync(ResourceFilter filter);
    Task UpdateAsync(Resource resource);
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
