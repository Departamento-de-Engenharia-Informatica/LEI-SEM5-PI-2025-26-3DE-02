namespace PrologConnector.Models;

public class ScheduledVessel
{
    public string VesselId { get; set; } = string.Empty;
    public int OperationStartTime { get; set; }
    public int OperationEndTime { get; set; }
}
