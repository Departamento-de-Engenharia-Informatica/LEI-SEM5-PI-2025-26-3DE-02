using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using PrologConnector.Models;

namespace PrologConnector.Services;

// Lightweight stub to remain present if other code references this type.
// The project uses `PrologProcessService` at runtime; this class throws if used.
public sealed class PrologSchedulingService : ISchedulingService
{
    public PrologSchedulingService(IOptions<PrologSettings> options, ILogger<PrologSchedulingService> logger)
    {
        // Intentionally empty - process-based implementation is preferred.
    }

    public ScheduleResponse CalculateOptimalSchedule(List<VesselData> vessels)
    {
        throw new NotSupportedException("PrologSchedulingService (managed binding) is not available in this build. Use PrologProcessService instead.");
    }
}
