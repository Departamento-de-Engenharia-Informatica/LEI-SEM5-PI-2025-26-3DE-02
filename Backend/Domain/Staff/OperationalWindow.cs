namespace Domain.Staff;

/// <summary>
/// Representa a janela operacional (dias e horas) em que um StaffMember está disponível.
/// </summary>
public class OperationalWindow
{
    public IReadOnlyList<DayOfWeek> DaysOfWeek { get; private set; }
    public TimeSpan StartHour { get; }
    public TimeSpan EndHour { get; }

    // Parameterless constructor for EF Core
    protected OperationalWindow() { DaysOfWeek = new List<DayOfWeek>(); }

    /// <summary>
    /// Cria uma janela operacional válida, exigindo pelo menos um dia e que a hora de início seja anterior à hora de fim.
    /// </summary>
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

    /// <summary>
    /// Representação textual da janela operacional (dias e intervalo horário).
    /// </summary>
    public override string ToString() => $"{string.Join(",", DaysOfWeek ?? new List<DayOfWeek>())} {StartHour}-{EndHour}";
}