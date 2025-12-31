namespace Oem.Domain.Entities;

public enum OperationPlanStatus
{
    Draft = 0,
    PendingApproval = 1,
    Approved = 2,
    InProgress = 3,
    Completed = 4,
    Cancelled = 5
}
