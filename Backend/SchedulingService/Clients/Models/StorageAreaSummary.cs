namespace SchedulingService.Clients.Models;

public record StorageAreaSummary
{
    public Guid Id { get; init; }
    public string Location { get; init; } = string.Empty;
    public int MaxCapacityTEU { get; init; }
    public int CurrentOccupancyTEU { get; init; }
    public bool ServesAllDocks { get; init; }
    public List<int> AssociatedDocks { get; init; } = new();
}
