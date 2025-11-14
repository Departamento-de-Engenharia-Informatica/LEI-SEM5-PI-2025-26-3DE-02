namespace SchedulingService.Clients.Models;

public record VesselVisitSummary
{
    public int Id { get; init; }
    public string ImoNumber { get; init; } = string.Empty;
    public DateTimeOffset EstimatedArrival { get; init; }
    public DateTimeOffset EstimatedDeparture { get; init; }
    public string Status { get; init; } = string.Empty;
    public int? AssignedDockId { get; init; }
}
