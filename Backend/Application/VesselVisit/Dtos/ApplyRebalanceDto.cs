namespace Application.VesselVisit.Dtos;

public record ApplyRebalanceDto
{
    public List<DockReassignmentDto> Reassignments { get; init; } = [];
    public string Reason { get; init; } = string.Empty;

    public void Validate()
    {
        if (Reassignments == null || Reassignments.Count == 0)
            throw new ArgumentException("At least one reassignment is required.");

        if (string.IsNullOrWhiteSpace(Reason))
            throw new ArgumentException("Reason for rebalancing is required.");

        foreach (var reassignment in Reassignments)
        {
            if (reassignment.VesselVisitId <= 0)
                throw new ArgumentException($"Invalid vessel visit ID: {reassignment.VesselVisitId}");
                
            if (reassignment.OriginalDockId <= 0)
                throw new ArgumentException($"Invalid original dock ID: {reassignment.OriginalDockId}");
                
            if (reassignment.NewDockId <= 0)
                throw new ArgumentException($"Invalid new dock ID: {reassignment.NewDockId}");
        }
    }
}

