namespace Oem.Application.Contracts.Dtos;

public record AssignedResourceDto
{
    public Guid Id { get; init; }
    public Guid OperationTaskId { get; init; }
    public Guid ResourceId { get; init; }
    public string ResourceType { get; init; } = string.Empty;
    public DateTimeOffset StartWindow { get; init; }
    public DateTimeOffset EndWindow { get; init; }
    public string Metadata { get; init; } = string.Empty;
}
