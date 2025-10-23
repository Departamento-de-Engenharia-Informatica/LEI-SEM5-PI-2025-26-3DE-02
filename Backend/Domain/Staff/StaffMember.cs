namespace Domain.Staff;
using Domain.Shared;

public enum StaffStatus
{
    AVAILABLE,
    UNAVAILABLE,
    INACTIVE
}

public class StaffMember : Domain.Shared.Entity<StaffMemberId>, IAggregateRoot
{
    // Id is inherited from Entity<StaffMemberId>
    public string? ShortName { get; private set; }
    public Domain.Shared.Email? Email { get; private set; }
    public Domain.Shared.Phone? Phone { get; private set; }
    public List<string>? Qualifications { get; private set; } // List of QualificationIds
    public OperationalWindow? OperationalWindow { get; private set; }
    public StaffStatus Status { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    // Audit trail for status changes
    public List<StatusChangeHistory>? StatusChangeHistory { get; private set; }

    // Parameterless constructor for EF Core
    protected StaffMember() { }

    public StaffMember(StaffMemberId id, string shortName, Domain.Shared.Email email, Domain.Shared.Phone phone, List<string> qualifications, OperationalWindow operationalWindow)
    {
        if (id is null) throw new ArgumentNullException(nameof(id));
        if (string.IsNullOrWhiteSpace(shortName)) throw new ArgumentException("ShortName is required");
        Id = id;
        ShortName = shortName;
        Email = email ?? throw new ArgumentNullException(nameof(email));
        Phone = phone ?? throw new ArgumentNullException(nameof(phone));
        Qualifications = new List<string>(qualifications ?? new List<string>());
        OperationalWindow = operationalWindow ?? throw new ArgumentNullException(nameof(operationalWindow));
        Status = StaffStatus.AVAILABLE;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
        StatusChangeHistory = new List<StatusChangeHistory> { new StatusChangeHistory(Status, CreatedAt) };
    }

    // Convenience ctor accepting string id for minimal friction
    public StaffMember(string id, string shortName, Domain.Shared.Email email, Domain.Shared.Phone phone, List<string> qualifications, OperationalWindow operationalWindow)
        : this(new StaffMemberId(id), shortName, email, phone, qualifications, operationalWindow)
    {
    }

    public void Update(string shortName, Domain.Shared.Email email, Domain.Shared.Phone phone, List<string> qualifications, OperationalWindow operationalWindow)
    {
        ShortName = shortName;
        Email = email;
        Phone = phone;
        Qualifications = new List<string>(qualifications);
        OperationalWindow = operationalWindow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Deactivate()
    {
        if (Status != StaffStatus.INACTIVE)
        {
            Status = StaffStatus.INACTIVE;
            UpdatedAt = DateTime.UtcNow;
            if (StatusChangeHistory != null)
                StatusChangeHistory.Add(new StatusChangeHistory(Status, UpdatedAt));
        }
    }

    public void Reactivate()
    {
        if (Status == StaffStatus.INACTIVE)
        {
            Status = StaffStatus.AVAILABLE;
            UpdatedAt = DateTime.UtcNow;
            if (StatusChangeHistory != null)
                StatusChangeHistory.Add(new StatusChangeHistory(Status, UpdatedAt));
        }
    }
}

public class StatusChangeHistory
{
    public StaffStatus Status { get; private set; }
    public DateTime ChangedAt { get; private set; }

    protected StatusChangeHistory() { }

    public StatusChangeHistory(StaffStatus status, DateTime changedAt)
    {
        Status = status;
        ChangedAt = changedAt;
    }
}