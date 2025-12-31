using Oem.Application.Contracts.Dtos;

namespace Oem.Application.Contracts.Requests;

public record UpdateOperationPlanRequest
{
    public string Notes { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public IReadOnlyCollection<OperationTaskDto> Tasks { get; init; } = Array.Empty<OperationTaskDto>();
}
