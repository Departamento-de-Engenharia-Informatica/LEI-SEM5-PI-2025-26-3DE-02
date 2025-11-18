namespace Application.VesselVisit.Dtos;

public record ApproveVesselVisitDto
{
    public int DockId { get; init; }

    public void Validate()
    {

        if (DockId <= 0)
            throw new ArgumentException("Dock ID is required and must be greater than 0.");
    }
}

