using Oem.Application.Contracts.Dtos;

namespace Oem.Application.Contracts.Requests;

public record CreateOperationPlanRequest
{
    public Guid VvnId { get; init; }
    public DateOnly TargetDate { get; init; }
    public string Algorithm { get; init; } = string.Empty;
    public string Notes { get; init; } = string.Empty;
    public string CreatedByUserId { get; init; } = string.Empty;
    public string CreatedByName { get; init; } = string.Empty;
    // Use create-specific DTOs so incoming payloads can carry external string IDs for resources
    public IReadOnlyCollection<CreateOperationTaskRequest> Tasks { get; init; } = Array.Empty<CreateOperationTaskRequest>();
}
