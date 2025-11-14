using PrologConnector.Models;

namespace PrologConnector.Services;

public interface ISchedulingService
{
    ScheduleResponse CalculateOptimalSchedule(List<VesselData> vessels);
}
