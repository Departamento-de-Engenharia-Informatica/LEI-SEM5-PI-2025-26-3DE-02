namespace Oem.Infrastructure.Options;

public class SchedulingOptions
{
    public string BaseUrl { get; set; } = "http://localhost:5182";
    public int TimeoutSeconds { get; set; } = 30;
}
