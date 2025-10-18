using Application.Resource.Dtos;
using Domain.Common;
using Domain.Resource;
using Domain.Shared;

namespace Application.Resource;

public class ResourceService : IResourceService
{
    private readonly IResourceRepository _resourceRepository;
    private readonly IUnitOfWork _unitOfWork;

    public ResourceService(IResourceRepository resourceRepository, IUnitOfWork unitOfWork)
    {
        _resourceRepository = resourceRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<List<ResourceDto>> GetAllResources()
    {
        var resources = await _resourceRepository.FindAllAsync(new ResourceFilter());
        return resources.Select(MapToDto).ToList();
    }

    public async Task<ResourceDto> GetResourceById(int id)
    {
        var resource = await _resourceRepository.GetByIdAsync(new ResourceId(id));
        if (resource == null)
            throw new NotFoundHttpException("Resource not found");

        return MapToDto(resource);
    }

    public async Task<List<ResourceDto>> SearchResources(
        string? code, 
        string? description, 
        ResourceKind? kind, 
        ResourceStatus? status, 
        string? assignedArea)
    {
        var filter = new ResourceFilter
        {
            Code = code,
            Description = description,
            Kind = kind,
            Status = status,
            AssignedArea = assignedArea
        };

        var resources = await _resourceRepository.FindAllAsync(filter);
        return resources.Select(MapToDto).ToList();
    }

    public async Task<ResourceDto> CreateResource(CreateResourceDto dto)
    {
        // Validate that code doesn't already exist
        var resourceCode = new ResourceCode(dto.Code);
        if (await _resourceRepository.ExistsAsync(resourceCode))
            throw new ConflictHttpException($"Resource with code '{dto.Code}' already exists");

        // Create operational capacity based on resource kind
        OperationalCapacity operationalCapacity = CreateOperationalCapacity(dto);

        // Create setup time
        var setupTime = new SetupTime(dto.SetupTimeMinutes);

        // Create resource
        var resource = new Domain.Resource.Resource(
            resourceCode,
            dto.Description,
            dto.Kind,
            operationalCapacity,
            dto.AssignedArea,
            setupTime,
            dto.RequiredQualificationCodes ?? new List<string>()
        );

        await _resourceRepository.AddAsync(resource);
        await _unitOfWork.CommitAsync();

        return MapToDto(resource);
    }

    public async Task<ResourceDto> UpdateResource(int id, UpdateResourceDto dto)
    {
        var resource = await _resourceRepository.GetByIdAsync(new ResourceId(id));
        if (resource == null)
            throw new NotFoundHttpException("Resource not found");

        // Update properties
        resource.ChangeDescription(dto.Description);
        resource.ChangeKind(dto.Kind);
        resource.ChangeAssignedArea(dto.AssignedArea);
        resource.ChangeSetupTime(new SetupTime(dto.SetupTimeMinutes));
        resource.ChangeRequiredQualifications(dto.RequiredQualificationCodes ?? new List<string>());

        // Update operational capacity based on resource kind
        var operationalCapacity = CreateOperationalCapacity(dto);
        resource.ChangeOperationalCapacity(operationalCapacity);

        await _unitOfWork.CommitAsync();

        return MapToDto(resource);
    }

    public async Task UpdateResourceStatus(int id, UpdateResourceStatusDto dto)
    {
        var resource = await _resourceRepository.GetByIdAsync(new ResourceId(id));
        if (resource == null)
            throw new NotFoundHttpException("Resource not found");

        resource.ChangeStatus(dto.Status);

        await _unitOfWork.CommitAsync();
    }

    private static OperationalCapacity CreateOperationalCapacity(CreateResourceDto dto)
    {
        return dto.Kind switch
        {
            ResourceKind.Crane_Fixed or ResourceKind.Crane_Mobile => 
                new CraneCapacity(dto.ContainersPerHour ?? throw new BadRequestHttpException("ContainersPerHour is required for crane resources")),
            
            ResourceKind.Truck => 
                new TruckCapacity(
                    dto.ContainersPerTrip ?? throw new BadRequestHttpException("ContainersPerTrip is required for truck resources"),
                    dto.AverageSpeedKmPerHour ?? throw new BadRequestHttpException("AverageSpeedKmPerHour is required for truck resources")),
            
            ResourceKind.Other => 
                new GenericCapacity(dto.CapacityDescription ?? throw new BadRequestHttpException("CapacityDescription is required for other resource types")),
            
            _ => throw new BadRequestHttpException("Invalid resource kind")
        };
    }

    private static OperationalCapacity CreateOperationalCapacity(UpdateResourceDto dto)
    {
        return dto.Kind switch
        {
            ResourceKind.Crane_Fixed or ResourceKind.Crane_Mobile => 
                new CraneCapacity(dto.ContainersPerHour ?? throw new BadRequestHttpException("ContainersPerHour is required for crane resources")),
            
            ResourceKind.Truck => 
                new TruckCapacity(
                    dto.ContainersPerTrip ?? throw new BadRequestHttpException("ContainersPerTrip is required for truck resources"),
                    dto.AverageSpeedKmPerHour ?? throw new BadRequestHttpException("AverageSpeedKmPerHour is required for truck resources")),
            
            ResourceKind.Other => 
                new GenericCapacity(dto.CapacityDescription ?? throw new BadRequestHttpException("CapacityDescription is required for other resource types")),
            
            _ => throw new BadRequestHttpException("Invalid resource kind")
        };
    }

    private static ResourceDto MapToDto(Domain.Resource.Resource resource)
    {
        return new ResourceDto(
            resource.Id.AsInt(),
            resource.Code.Value,
            resource.Description,
            resource.Kind,
            resource.OperationalCapacity.GetDescription(),
            resource.AssignedArea,
            resource.Status,
            resource.SetupTime.Minutes,
            resource.RequiredQualificationCodes
        );
    }
}
