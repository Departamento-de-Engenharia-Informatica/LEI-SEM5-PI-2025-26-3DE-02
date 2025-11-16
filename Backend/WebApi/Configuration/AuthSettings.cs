using Domain.Auth;

namespace WebApi.Configuration;

public class AuthSettings
{
    public const string SectionName = "Authentication";

    public GoogleSettings Google { get; set; } = new();
    public JwtSettings Jwt { get; set; } = new();
    public ServiceAccountSettings ServiceAccount { get; set; } = new();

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

        if (ServiceAccount.Enabled)
        {
            if (string.IsNullOrWhiteSpace(ServiceAccount.ClientId))
                throw new InvalidOperationException("Authentication:ServiceAccount:ClientId is not configured");

            if (string.IsNullOrWhiteSpace(ServiceAccount.ClientSecret))
                throw new InvalidOperationException("Authentication:ServiceAccount:ClientSecret is not configured");

            if (string.IsNullOrWhiteSpace(ServiceAccount.UserId))
                throw new InvalidOperationException("Authentication:ServiceAccount:UserId is not configured");

            if (string.IsNullOrWhiteSpace(ServiceAccount.Email))
                throw new InvalidOperationException("Authentication:ServiceAccount:Email is not configured");
        }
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

public class ServiceAccountSettings
{
    public bool Enabled { get; set; } = false;
    public string ClientId { get; set; } = string.Empty;
    public string ClientSecret { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public Role Role { get; set; } = Role.LogisticsOperator;
}
