namespace WebApi.Configuration;

public class AuthSettings
{
    public const string SectionName = "Authentication";

    public GoogleSettings Google { get; set; } = new();
    public JwtSettings Jwt { get; set; } = new();

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(Google.ClientId))
            throw new InvalidOperationException("Authentication:Google:ClientId is not configured");
        
        if (string.IsNullOrWhiteSpace(Google.ClientSecret))
            throw new InvalidOperationException("Authentication:Google:ClientSecret is not configured");
        
        if (string.IsNullOrWhiteSpace(Jwt.SecretKey))
            throw new InvalidOperationException("Authentication:Jwt:SecretKey is not configured");

        if (Jwt.SecretKey.Length < 32)
            throw new InvalidOperationException("Authentication:Jwt:SecretKey must be at least 32 characters");
    }
}

public class GoogleSettings
{
    public string ClientId { get; set; } = string.Empty;
    public string ClientSecret { get; set; } = string.Empty;
}

public class JwtSettings
{
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public string SecretKey { get; set; } = string.Empty;
    public int ExpirationMinutes { get; set; } = 60;
}
