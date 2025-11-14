namespace SchedulingService.Clients.Models;

public record StaffMemberSummary
{
    public string Id { get; init; } = string.Empty;
    public string ShortName { get; init; } = string.Empty;
    public IEnumerable<string> Qualifications { get; init; } = Array.Empty<string>();
    public IEnumerable<DayOfWeek> DaysOfWeek { get; init; } = Array.Empty<DayOfWeek>();
    public TimeSpan StartHour { get; init; }
    public TimeSpan EndHour { get; init; }
    public string Status { get; init; } = string.Empty;
}
