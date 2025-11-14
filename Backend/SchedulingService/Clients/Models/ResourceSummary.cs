namespace SchedulingService.Clients.Models;

public record ResourceSummary
{
    public int Id { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string Kind { get; init; } = string.Empty;
    public string? AssignedArea { get; init; }
    public string Status { get; init; } = string.Empty;
    public int SetupTimeMinutes { get; init; }
    public List<string> RequiredQualificationCodes { get; init; } = new();
}
