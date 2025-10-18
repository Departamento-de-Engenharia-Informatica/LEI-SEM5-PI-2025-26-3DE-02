using Domain.VesselVisit;



public record VesselVisitDecisionDto(
    int Id,
    DecisionType DecisionType,
    int OfficerId,
    int? AssignedDockId,
    string? RejectionReason,
    DateTime DecisionTimestamp);
