using Oem.Application.Contracts.Dtos;
using Oem.Application.Contracts.Requests;

namespace Oem.Application.Contracts.Services;

public interface IOperationPlanService
{
    Task<IReadOnlyCollection<OperationPlanDto>> GenerateAsync(GenerateOperationPlansRequest request, CancellationToken cancellationToken = default);
    Task<OperationPlanDto> CreateAsync(CreateOperationPlanRequest request, CancellationToken cancellationToken = default);
    Task<OperationPlanDto?> GetAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyCollection<OperationPlanDto>> QueryAsync(OperationPlanQuery query, CancellationToken cancellationToken = default);
    Task<OperationPlanDto?> UpdateAsync(Guid id, UpdateOperationPlanRequest request, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default);
}
