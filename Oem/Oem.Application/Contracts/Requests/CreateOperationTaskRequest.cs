using System.Collections.Generic;

namespace Oem.Application.Contracts.Requests;

public record CreateOperationTaskRequest
{
    public string VvnId { get; init; } = string.Empty; // string to allow external ids; resolved to GUID server-side
    public string VesselId { get; init; } = string.Empty;
    public int SequenceNo { get; init; }
    public string OperationType { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public DateTimeOffset StartWindow { get; init; }
    public DateTimeOffset EndWindow { get; init; }
    public string Remarks { get; init; } = string.Empty;
    public IReadOnlyCollection<CreateAssignedResourceRequest> Resources { get; init; } = Array.Empty<CreateAssignedResourceRequest>();
}
