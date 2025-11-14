namespace SchedulingService.Clients.Models;

public record DockSummary
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Terminal { get; init; } = string.Empty;
    public string Berth { get; init; } = string.Empty;
}
