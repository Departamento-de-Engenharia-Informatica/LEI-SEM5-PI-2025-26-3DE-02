using System.Collections.ObjectModel;

namespace Oem.Domain.Entities;

public class OperationPlan
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid VvnId { get; init; }
    public DateOnly TargetDate { get; init; }
    public string Algorithm { get; init; } = string.Empty;
    public OperationPlanStatus Status { get; set; } = OperationPlanStatus.Draft;
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
    public string CreatedByUserId { get; init; } = string.Empty;
    public string CreatedByName { get; init; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public List<OperationTask> Tasks { get; set; } = new();

    public OperationPlan()
    {
    }

    public OperationPlan(Guid vvnId, DateOnly targetDate, string algorithm, string createdByUserId, string createdByName, IEnumerable<OperationTask>? tasks = null)
    {
        VvnId = vvnId;
        TargetDate = targetDate;
        Algorithm = algorithm;
        CreatedByUserId = createdByUserId;
        CreatedByName = createdByName;
        if (tasks is not null)
        {
            Tasks.AddRange(tasks);
        }
    }
}
