namespace SchedulingService.Contracts;

public class PlannedTaskDto
{
    public string VesselId { get; set; } = string.Empty;
    public DateTime Start { get; set; }
    public DateTime End { get; set; }
    public string Crane { get; set; } = string.Empty;
    public List<string> Staff { get; set; } = new();
}

public class DailyScheduleResponse
{
    public string Status { get; set; } = "ok";
    public string Message { get; set; } = "Scheduling computed (mock)";
    public List<PlannedTaskDto> Result { get; set; } = new();
}
