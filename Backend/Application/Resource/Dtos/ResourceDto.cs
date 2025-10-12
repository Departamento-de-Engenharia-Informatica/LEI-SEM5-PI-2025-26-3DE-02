namespace Application.Resource.Dtos;

using Domain.Resource;

public record ResourceDto(
    int Id,
    string Code,
    string Description,
    ResourceKind Kind,
    string OperationalCapacity,
    string? AssignedArea,
    ResourceStatus Status,
    int SetupTimeMinutes,
    List<string> RequiredQualificationCodes
);
