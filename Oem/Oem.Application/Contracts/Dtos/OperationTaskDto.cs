namespace Oem.Application.Contracts.Dtos;

public record OperationTaskDto
{
    public Guid Id { get; init; }
    public Guid OperationPlanId { get; init; }
    public Guid VvnId { get; init; }
    public string VesselExternalId { get; init; } = string.Empty;
    public int SequenceNo { get; init; }
    public string OperationType { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public DateTimeOffset StartWindow { get; init; }
    public DateTimeOffset EndWindow { get; init; }
    public string Remarks { get; init; } = string.Empty;
    public IReadOnlyCollection<AssignedResourceDto> Resources { get; init; } = Array.Empty<AssignedResourceDto>();
}
