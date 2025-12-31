namespace Oem.Application.Contracts.Requests;

public record OperationPlanQuery
{
    public DateOnly? TargetDate { get; init; }
    public Guid? VvnId { get; init; }
    public string? Status { get; init; }
}
