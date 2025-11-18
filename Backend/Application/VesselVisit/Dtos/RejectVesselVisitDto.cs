﻿namespace Application.VesselVisit.Dtos;

public record RejectVesselVisitDto
{
    public string RejectionReason { get; init; } = string.Empty;

    public void Validate()
    {

        if (string.IsNullOrWhiteSpace(RejectionReason))
            throw new ArgumentException("Rejection reason is required.");

        if (RejectionReason.Length < 10)
            throw new ArgumentException("Rejection reason must be at least 10 characters.");
    }
}

