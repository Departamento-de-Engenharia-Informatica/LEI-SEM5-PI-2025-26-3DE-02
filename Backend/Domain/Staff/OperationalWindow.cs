using System;
using System.Collections.Generic;

namespace Backend.Domain.Staff
{
    public class OperationalWindow
    {
        public List<DayOfWeek>? DaysOfWeek { get; set; }
        public TimeSpan StartHour { get; set; }
        public TimeSpan EndHour { get; set; }

        // Parameterless constructor for EF Core
        public OperationalWindow() { }

        public OperationalWindow(List<DayOfWeek> daysOfWeek, TimeSpan startHour, TimeSpan endHour)
        {
            if (daysOfWeek == null || daysOfWeek.Count == 0)
                throw new ArgumentException("At least one day of week required");
            if (startHour >= endHour)
                throw new ArgumentException("Start hour must be before end hour");
            DaysOfWeek = daysOfWeek;
            StartHour = startHour;
            EndHour = endHour;
        }

        public override string ToString() => $"{string.Join(",", DaysOfWeek ?? new List<DayOfWeek>())} {StartHour}-{EndHour}";
    }
}