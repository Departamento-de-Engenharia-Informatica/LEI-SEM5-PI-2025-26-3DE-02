namespace Application.VesselVisit.Dtos;

public record ApproveVesselVisitDto
{
    public int OfficerId { get; init; }
    public int DockId { get; init; }

    public void Validate()
    {
        if (OfficerId <= 0)
            throw new ArgumentException("Officer ID is required and must be greater than 0.");

        if (DockId <= 0)
            throw new ArgumentException("Dock ID is required and must be greater than 0.");
    }
}

