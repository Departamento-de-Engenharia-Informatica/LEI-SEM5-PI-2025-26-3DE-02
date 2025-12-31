namespace Oem.Application.Contracts.Requests;

public record CreateAssignedResourceRequest
{
    public string ResourceId { get; init; } = string.Empty; // external id from scheduler
    public string ResourceType { get; init; } = string.Empty;
    public DateTimeOffset StartWindow { get; init; }
    public DateTimeOffset EndWindow { get; init; }
    public string Metadata { get; init; } = string.Empty;
}
