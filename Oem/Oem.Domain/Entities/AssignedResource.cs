namespace Oem.Domain.Entities;

public class AssignedResource
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OperationTaskId { get; set; }
    public Guid ResourceId { get; init; }
    public string ResourceType { get; init; } = string.Empty;
    public DateTimeOffset StartWindow { get; init; }
    public DateTimeOffset EndWindow { get; init; }
    public string Metadata { get; init; } = string.Empty;

    public AssignedResource()
    {
    }

    public AssignedResource(Guid operationTaskId, Guid resourceId, string resourceType, DateTimeOffset startWindow, DateTimeOffset endWindow, string metadata = "")
    {
        OperationTaskId = operationTaskId;
        ResourceId = resourceId;
        ResourceType = resourceType;
        StartWindow = startWindow;
        EndWindow = endWindow;
        Metadata = metadata;
    }
}
