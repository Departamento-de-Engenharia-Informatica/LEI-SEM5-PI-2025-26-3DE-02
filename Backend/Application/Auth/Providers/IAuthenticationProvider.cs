using Domain.Auth;

namespace Application.Auth.Providers;

public interface IAuthenticationProvider
{
    AuthProvider ProviderType { get; }
    Task<ExternalAuthResult> AuthenticateAsync(ExternalAuthRequest request);
}

public class ExternalAuthRequest
{
    public string ExternalId { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
}

public class ExternalAuthResult
{
    public string ExternalId { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public bool IsValid { get; set; }
    public string? ErrorMessage { get; set; }
}
