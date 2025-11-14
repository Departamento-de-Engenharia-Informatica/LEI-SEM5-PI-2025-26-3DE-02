namespace PrologConnector.Models;

public class ScheduleResponse
{
    public int TotalDelay { get; set; }
    public List<ScheduledVessel> OptimalSequence { get; set; } = new();
}
