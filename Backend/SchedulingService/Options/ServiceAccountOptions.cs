namespace SchedulingService.Options;

public class ServiceAccountOptions
{
    public string ClientId { get; set; } = string.Empty;
    public string ClientSecret { get; set; } = string.Empty;
    public string TokenEndpoint { get; set; } = string.Empty;
    public int ClockSkewSeconds { get; set; } = 15;
}
