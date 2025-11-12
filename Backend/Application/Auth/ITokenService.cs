using Application.Auth.Dtos;
using Domain.Auth;

namespace Application.Auth;

public interface ITokenService
{
    Task<TokenValidationResult> ValidateTokenAsync(string token);
    Task<bool> IsTokenExpiredAsync(string token);
    Task<string> RefreshTokenAsync(string expiredToken);
    Task<TokenInfo> ParseTokenAsync(string token);
    string GenerateToken(string userId, string email, Role role);
}
