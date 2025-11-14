using Application.Auth.Dtos;

namespace Application.Auth;

public interface IAuthService
{
    Task<AuthResponseDto> AuthenticateWithGoogleAsync(string googleId, string email, string name);
    Task<AuthResponseDto> RefreshTokenAsync(string refreshToken);
    Task RevokeRefreshTokenAsync(string refreshToken);
    Task RevokeAllUserTokensAsync(string userId);
}
