namespace Domain.Staff;

public class OperationalWindow
{
    public IReadOnlyList<DayOfWeek> DaysOfWeek { get; private set; }
    public TimeSpan StartHour { get; }
    public TimeSpan EndHour { get; }

    // Parameterless constructor for EF Core
    protected OperationalWindow() { DaysOfWeek = new List<DayOfWeek>(); }

    public OperationalWindow(List<DayOfWeek> daysOfWeek, TimeSpan startHour, TimeSpan endHour)
    {
        if (daysOfWeek == null || daysOfWeek.Count == 0)
            throw new ArgumentException("At least one day of week required");
        if (startHour >= endHour)
            throw new ArgumentException("Start hour must be before end hour");
        DaysOfWeek = daysOfWeek.AsReadOnly();
        StartHour = startHour;
        EndHour = endHour;
    }

    public override string ToString() => $"{string.Join(",", DaysOfWeek ?? new List<DayOfWeek>())} {StartHour}-{EndHour}";
}