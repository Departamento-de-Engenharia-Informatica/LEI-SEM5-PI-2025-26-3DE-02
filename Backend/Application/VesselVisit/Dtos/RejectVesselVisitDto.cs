namespace Application.VesselVisit.Dtos;

public record RejectVesselVisitDto
{
    public int OfficerId { get; init; }
    public string RejectionReason { get; init; } = string.Empty;

    public void Validate()
    {
        if (OfficerId <= 0)
            throw new ArgumentException("Officer ID is required and must be greater than 0.");

        if (string.IsNullOrWhiteSpace(RejectionReason))
            throw new ArgumentException("Rejection reason is required.");

        if (RejectionReason.Length < 10)
            throw new ArgumentException("Rejection reason must be at least 10 characters.");
    }
}

