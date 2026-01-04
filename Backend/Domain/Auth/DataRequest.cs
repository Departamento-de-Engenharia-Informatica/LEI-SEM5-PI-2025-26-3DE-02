namespace Domain.Auth;

using Domain.Shared;

public class DataRequest : Entity<DataRequestId>, IAggregateRoot
{
    public UserId UserId { get; private set; }
    public DataRequestType Type { get; private set; }
    public DataRequestStatus Status { get; private set; }
    public DateTime RequestedAt { get; private set; }
    public DateTime? CompletedAt { get; private set; }
    public string Details { get; private set; }

    protected DataRequest()
    {
    }

    public DataRequest(UserId userId, DataRequestType type, string details)
    {
        Id = new DataRequestId(Guid.NewGuid());
        UserId = userId ?? throw new ArgumentNullException(nameof(userId));
        Type = type;
        Status = DataRequestStatus.Pending;
        RequestedAt = DateTime.UtcNow;
        Details = details ?? string.Empty;
    }

    public void MarkAsCompleted()
    {
        Status = DataRequestStatus.Completed;
        CompletedAt = DateTime.UtcNow;
    }
    
    public void MarkAsRejected()
    {
        Status = DataRequestStatus.Rejected;
        CompletedAt = DateTime.UtcNow;
    }
}
