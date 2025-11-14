using Domain.Auth;

namespace Application.Auth.Providers;

public class GoogleAuthenticationProvider : IAuthenticationProvider
{
    public AuthProvider ProviderType => AuthProvider.Google;

    public Task<ExternalAuthResult> AuthenticateAsync(ExternalAuthRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.ExternalId) || 
            string.IsNullOrWhiteSpace(request.Email))
        {
            return Task.FromResult(new ExternalAuthResult
            {
                IsValid = false,
                ErrorMessage = "Invalid Google authentication data"
            });
        }

        return Task.FromResult(new ExternalAuthResult
        {
            ExternalId = request.ExternalId,
            Email = request.Email,
            Name = request.Name,
            IsValid = true
        });
    }
}
