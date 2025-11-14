using Application.Auth.Dtos;
using Domain.Auth;

namespace Application.Auth;

public interface ITokenService
{
    Task<TokenValidationResult> ValidateTokenAsync(string token);
    Task<bool> IsTokenExpiredAsync(string token);
    Task<TokenInfo> ParseTokenAsync(string token);
    string GenerateAccessToken(string userId, string email, Role role);
    string GenerateRefreshToken();
}
