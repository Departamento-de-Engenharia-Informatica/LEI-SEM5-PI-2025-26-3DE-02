namespace Oem.Domain.Entities;

public class OperationTask
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OperationPlanId { get; set; }
    public Guid VvnId { get; set; }
    public string VesselExternalId { get; set; } = string.Empty;
    public int SequenceNo { get; init; }
    public string OperationType { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public DateTimeOffset StartWindow { get; init; }
    public DateTimeOffset EndWindow { get; init; }
    public string Remarks { get; init; } = string.Empty;
    public List<AssignedResource> Resources { get; set; } = new();

    public OperationTask()
    {
    }

    public OperationTask(Guid operationPlanId, Guid vvnId, string vesselExternalId, int sequenceNo, string operationType, string location, DateTimeOffset startWindow, DateTimeOffset endWindow, string remarks, IEnumerable<AssignedResource>? resources = null)
    {
        OperationPlanId = operationPlanId;
        VvnId = vvnId;
        VesselExternalId = vesselExternalId;
        SequenceNo = sequenceNo;
        OperationType = operationType;
        Location = location;
        StartWindow = startWindow;
        EndWindow = endWindow;
        Remarks = remarks;
        if (resources is not null)
        {
            Resources.AddRange(resources);
        }
    }
}
