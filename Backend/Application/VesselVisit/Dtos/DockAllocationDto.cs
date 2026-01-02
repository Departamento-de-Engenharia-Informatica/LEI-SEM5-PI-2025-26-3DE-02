namespace Application.VesselVisit.Dtos;

public record DockAllocationDto
{
    public int DockId { get; init; }
    public string DockName { get; init; } = string.Empty;
    public List<int> VesselVisitIds { get; init; } = [];
    public int TotalContainers { get; init; }
    public double UtilizationPercentage { get; init; }
}

