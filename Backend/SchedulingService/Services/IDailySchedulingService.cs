using SchedulingService.Contracts;

namespace SchedulingService.Services;

public interface IDailySchedulingService
{
    Task<DailyScheduleResponse> ScheduleAsync(DailyScheduleRequest request, CancellationToken ct = default);
}
