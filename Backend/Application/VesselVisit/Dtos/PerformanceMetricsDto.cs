namespace Application.VesselVisit.Dtos;

public record PerformanceMetricsDto
{
    public double TotalExpectedDelay { get; init; }
    public double AverageUtilization { get; init; }
    public int OverloadedDocks { get; init; }
    public int UnderutilizedDocks { get; init; }
}

