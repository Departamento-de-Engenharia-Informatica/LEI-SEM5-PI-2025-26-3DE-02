namespace Domain.Resources;

public class SetupTime : IEquatable<SetupTime>
{
    public int Minutes { get; private set; }

    private SetupTime() { }

    public SetupTime(int minutes)
    {
        if (minutes < 0)
            throw new ArgumentException("Setup time must be non-negative.");

        if (minutes > 1440)
            throw new ArgumentException("Setup time cannot exceed 1440 minutes (24 hours).");

        Minutes = minutes;
    }

    public int ToMinutes() => Minutes;
    
    public double ToHours() => Minutes / 60.0;
    
    public int ToSeconds() => Minutes * 60;
    
    public TimeSpan ToTimeSpan() => TimeSpan.FromMinutes(Minutes);

    public static SetupTime FromMinutes(int minutes) => new SetupTime(minutes);
    
    public static SetupTime FromHours(double hours)
    {
        if (hours < 0)
            throw new ArgumentException("Hours must be non-negative.");
        
        return new SetupTime((int)Math.Round(hours * 60));
    }
    
    public static SetupTime FromSeconds(int seconds)
    {
        if (seconds < 0)
            throw new ArgumentException("Seconds must be non-negative.");
        
        return new SetupTime((int)Math.Round(seconds / 60.0));
    }

    public override string ToString() => $"{Minutes} minutes";
    
    public string ToFormattedString()
    {
        if (Minutes < 60)
            return $"{Minutes} minutes";
        
        int hours = Minutes / 60;
        int remainingMinutes = Minutes % 60;
        
        if (remainingMinutes == 0)
            return $"{hours} hour{(hours != 1 ? "s" : "")}";
        
        return $"{hours} hour{(hours != 1 ? "s" : "")} {remainingMinutes} minute{(remainingMinutes != 1 ? "s" : "")}";
    }

    public override bool Equals(object? obj)
    {
        return Equals(obj as SetupTime);
    }

    public bool Equals(SetupTime? other)
    {
        return other != null && Minutes == other.Minutes;
    }

    public override int GetHashCode() => Minutes.GetHashCode();

    // Arithmetic operators
    public static SetupTime operator +(SetupTime a, SetupTime b)
    {
        return new SetupTime(a.Minutes + b.Minutes);
    }

    public static SetupTime operator -(SetupTime a, SetupTime b)
    {
        int result = a.Minutes - b.Minutes;
        return new SetupTime(result < 0 ? 0 : result);
    }

    public static bool operator >(SetupTime a, SetupTime b) => a.Minutes > b.Minutes;
    
    public static bool operator <(SetupTime a, SetupTime b) => a.Minutes < b.Minutes;
    
    public static bool operator >=(SetupTime a, SetupTime b) => a.Minutes >= b.Minutes;
    
    public static bool operator <=(SetupTime a, SetupTime b) => a.Minutes <= b.Minutes;
}