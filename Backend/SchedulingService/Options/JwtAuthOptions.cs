namespace SchedulingService.Options;

public class JwtAuthOptions
{
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public string SecretKey { get; set; } = string.Empty;
    public string Subject { get; set; } = "SchedulingService";
    public string Email { get; set; } = "scheduling-service@local";
    public string Role { get; set; } = "System";
    public int ExpirationMinutes { get; set; } = 30;
}
