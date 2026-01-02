namespace Application.VesselVisit.Dtos;

public record RebalanceDockResponseDto
{
    public List<DockAllocationDto> OriginalAllocations { get; init; } = [];
    public List<DockAllocationDto> ProposedAllocations { get; init; } = [];
    public List<DockReassignmentDto> Reassignments { get; init; } = [];
    public PerformanceMetricsDto OriginalMetrics { get; init; } = new();
    public PerformanceMetricsDto ProposedMetrics { get; init; } = new();
    public double ImprovementPercentage { get; init; }
    public string Message { get; init; } = string.Empty;
}

