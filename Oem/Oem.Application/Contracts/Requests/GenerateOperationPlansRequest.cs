namespace Oem.Application.Contracts.Requests;

public record GenerateOperationPlansRequest
{
    public DateOnly TargetDate { get; init; }
    public string Algorithm { get; init; } = string.Empty;
    public bool PreviewOnly { get; init; } = false;
    public string RequestedByUserId { get; init; } = string.Empty;
    public string RequestedByName { get; init; } = string.Empty;
}
