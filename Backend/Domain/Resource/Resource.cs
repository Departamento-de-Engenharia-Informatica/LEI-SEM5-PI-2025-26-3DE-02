using Domain.Shared;

namespace Domain.Resource;

public class Resource : Entity<ResourceId>, IAggregateRoot
{
    public ResourceCode Code { get; private set; } = null!;
    public string Description { get; private set; } = null!;
    public ResourceKind Kind { get; private set; }
    public OperationalCapacity OperationalCapacity { get; private set; } = null!;
    public string? AssignedArea { get; private set; }
    public ResourceStatus Status { get; private set; }
    public SetupTime SetupTime { get; private set; } = null!;
    public List<string> RequiredQualificationCodes { get; private set; } = new();
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    private Resource() { }

    public Resource(
        ResourceCode code,
        string description,
        ResourceKind kind,
        OperationalCapacity operationalCapacity,
        string? assignedArea,
        SetupTime setupTime,
        List<string> requiredQualificationCodes)
    {
        Code = code ?? throw new ArgumentNullException("Resource code is required.");
        ChangeDescription(description);
        ChangeKind(kind);
        ChangeOperationalCapacity(operationalCapacity);
        ChangeAssignedArea(assignedArea);
        ChangeSetupTime(setupTime);
        ChangeRequiredQualifications(requiredQualificationCodes);
        Status = ResourceStatus.Active;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void ChangeDescription(string description)
    {
        if (string.IsNullOrWhiteSpace(description))
            throw new ArgumentException("Description is required.");

        Description = description.Trim();
        UpdatedAt = DateTime.UtcNow;
    }

    public void ChangeKind(ResourceKind kind)
    {
        Kind = kind;
        UpdatedAt = DateTime.UtcNow;
    }

    public void ChangeOperationalCapacity(OperationalCapacity operationalCapacity)
    {
        OperationalCapacity = operationalCapacity ?? throw new ArgumentNullException("Operational capacity is required.");
        UpdatedAt = DateTime.UtcNow;
    }

    public void ChangeAssignedArea(string? assignedArea)
    {
        AssignedArea = string.IsNullOrWhiteSpace(assignedArea) ? null : assignedArea.Trim();
        UpdatedAt = DateTime.UtcNow;
    }

    public void ChangeStatus(ResourceStatus status)
    {
        Status = status;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Deactivate()
    {
        if (Status == ResourceStatus.Inactive)
            throw new ArgumentException("Resource is already inactive.");
        
        Status = ResourceStatus.Inactive;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Activate()
    {
        if (Status == ResourceStatus.Active)
            throw new ArgumentException("Resource is already active.");
        
        Status = ResourceStatus.Active;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetUnderMaintenance()
    {
        Status = ResourceStatus.UnderMaintenance;
        UpdatedAt = DateTime.UtcNow;
    }

    public void ChangeSetupTime(SetupTime setupTime)
    {
        SetupTime = setupTime ?? throw new ArgumentNullException("Setup time is required.");
        UpdatedAt = DateTime.UtcNow;
    }

    public void ChangeRequiredQualifications(List<string> qualificationCodes)
    {
        RequiredQualificationCodes = qualificationCodes ?? new List<string>();
        UpdatedAt = DateTime.UtcNow;
    }

    public void AddRequiredQualification(string qualificationCode)
    {
        if (string.IsNullOrWhiteSpace(qualificationCode))
            throw new ArgumentException("Qualification code cannot be empty.");

        if (!RequiredQualificationCodes.Contains(qualificationCode))
        {
            RequiredQualificationCodes.Add(qualificationCode);
            UpdatedAt = DateTime.UtcNow;
        }
    }

    public void RemoveRequiredQualification(string qualificationCode)
    {
        if (RequiredQualificationCodes.Remove(qualificationCode))
        {
            UpdatedAt = DateTime.UtcNow;
        }
    }
}