using Application.Resource.Dtos;
using Domain.Resource;

namespace Application.Resource;

public interface IResourceService
{
    Task<List<ResourceDto>> GetAllResources();
    Task<ResourceDto> GetResourceById(int id);
    Task<List<ResourceDto>> SearchResources(string? code, string? description, ResourceKind? kind, ResourceStatus? status, string? assignedArea);
    Task<ResourceDto> CreateResource(CreateResourceDto dto);
    Task<ResourceDto> UpdateResource(int id, UpdateResourceDto dto);
    Task UpdateResourceStatus(int id, UpdateResourceStatusDto dto);
}
