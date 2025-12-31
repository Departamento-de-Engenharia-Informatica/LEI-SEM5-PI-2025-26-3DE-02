namespace Oem.Application.Contracts.Dtos;

public record OperationPlanDto
{
    public Guid Id { get; init; }
    public Guid VvnId { get; init; }
    public DateOnly TargetDate { get; init; }
    public string Algorithm { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public DateTimeOffset CreatedAt { get; init; }
    public string CreatedByUserId { get; init; } = string.Empty;
    public string CreatedByName { get; init; } = string.Empty;
    public string Notes { get; init; } = string.Empty;
    public IReadOnlyCollection<OperationTaskDto> Tasks { get; init; } = Array.Empty<OperationTaskDto>();
}
