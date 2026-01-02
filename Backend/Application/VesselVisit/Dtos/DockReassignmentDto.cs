namespace Application.VesselVisit.Dtos;

public record DockReassignmentDto
{
    public int VesselVisitId { get; init; }
    public int OriginalDockId { get; init; }
    public int NewDockId { get; init; }
    public string Reason { get; init; } = string.Empty;
}


