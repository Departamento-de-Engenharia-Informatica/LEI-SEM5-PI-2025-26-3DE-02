using Domain.Shared;

namespace Domain.VesselVisit;

public class VesselVisitDecision : Entity<VesselVisitDecisionId>
{
    public VesselVisitId VesselVisitId { get; private set; }
    public DecisionType DecisionType { get; private set; }
    public int OfficerId { get; private set; }
    public int? AssignedDockId { get; private set; }
    public string? RejectionReason { get; private set; }
    public DateTime DecisionTimestamp { get; private set; }
    
    private VesselVisitDecision() { }

    public VesselVisitDecision(
        VesselVisitId vesselVisitId,
        DecisionType decisionType,
        int officerId,
        int? assignedDockId = null,
        string? rejectionReason = null)
    {
        VesselVisitId = vesselVisitId;
        DecisionType = decisionType;
        OfficerId = officerId;
        AssignedDockId = assignedDockId;
        RejectionReason = rejectionReason;
        DecisionTimestamp = DateTime.UtcNow;

        Validate();
    }

    private void Validate()
    {
        if (DecisionType == DecisionType.Approved && AssignedDockId == null)
            throw new ArgumentException("Approved decisions must have an assigned dock.");

        if (DecisionType == DecisionType.Rejected && string.IsNullOrWhiteSpace(RejectionReason))
            throw new ArgumentException("Rejected decisions must have a rejection reason.");

        if (DecisionType == DecisionType.Rejected && !string.IsNullOrWhiteSpace(RejectionReason) && RejectionReason.Length < 10)
            throw new ArgumentException("Rejection reason must be at least 10 characters.");
    }
}
