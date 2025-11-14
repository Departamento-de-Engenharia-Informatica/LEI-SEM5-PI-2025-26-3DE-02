using Application.Auth.Dtos;
using Domain.Auth;
using Microsoft.Extensions.Configuration;

namespace Application.Auth;

public class AuthService : IAuthService
{
    private readonly IUserService _userService;
    private readonly ITokenService _tokenService;
    private readonly IRefreshTokenRepository _refreshTokenRepository;
    private readonly IConfiguration _configuration;

    public AuthService(
        IUserService userService,
        ITokenService tokenService,
        IRefreshTokenRepository refreshTokenRepository,
        IConfiguration configuration)
    {
        _userService = userService;
        _tokenService = tokenService;
        _refreshTokenRepository = refreshTokenRepository;
        _configuration = configuration;
    }

    public async Task<AuthResponseDto> AuthenticateWithGoogleAsync(string googleId, string email, string name)
    {
        // Get or create user in database
        var userDto = await _userService.GetOrCreateUserAsync(googleId, email, name);

        // Parse role from string to enum
        if (!Enum.TryParse<Role>(userDto.Role, out var role))
        {
            role = Role.NoPermission;
        }

        // Generate access token (short-lived, 30 minutes)
        var accessToken = _tokenService.GenerateAccessToken(userDto.Id, userDto.Email, role);

        // Generate refresh token (long-lived, 30 days)
        var refreshTokenString = _tokenService.GenerateRefreshToken();
        var refreshTokenExpiryDays = int.Parse(_configuration["Authentication:Jwt:RefreshTokenExpirationDays"] ?? "30");
        
        var refreshToken = new RefreshToken(
            RefreshTokenId.Create(),
            new UserId(userDto.Id),
            refreshTokenString,
            DateTime.UtcNow.AddDays(refreshTokenExpiryDays)
        );

        await _refreshTokenRepository.AddAsync(refreshToken);

        var accessTokenExpiryMinutes = int.Parse(_configuration["Authentication:Jwt:ExpirationMinutes"] ?? "30");

        return new AuthResponseDto
        {
            AccessToken = accessToken,
            RefreshToken = refreshTokenString,
            AccessTokenExpiresIn = accessTokenExpiryMinutes * 60, // Convert to seconds
            RefreshTokenExpiresIn = refreshTokenExpiryDays * 24 * 60 * 60, // Convert to seconds
            User = userDto
        };
    }

    public async Task<AuthResponseDto> RefreshTokenAsync(string refreshTokenString)
    {
        var refreshToken = await _refreshTokenRepository.GetByTokenAsync(refreshTokenString);

        if (refreshToken == null || !refreshToken.IsValid())
        {
            throw new UnauthorizedAccessException("Invalid or expired refresh token");
        }

        // Get user
        var userDto = await _userService.GetUserByIdAsync(refreshToken.UserId.AsString());
        if (userDto == null)
        {
            throw new UnauthorizedAccessException("User not found");
        }

        // Parse role
        if (!Enum.TryParse<Role>(userDto.Role, out var role))
        {
            role = Role.NoPermission;
        }

        // Generate new access token
        var newAccessToken = _tokenService.GenerateAccessToken(userDto.Id, userDto.Email, role);

        // Generate new refresh token
        var newRefreshTokenString = _tokenService.GenerateRefreshToken();
        var refreshTokenExpiryDays = int.Parse(_configuration["Authentication:Jwt:RefreshTokenExpirationDays"] ?? "30");

        // Revoke old refresh token
        refreshToken.Revoke();
        await _refreshTokenRepository.UpdateAsync(refreshToken);

        // Create new refresh token
        var newRefreshToken = new RefreshToken(
            RefreshTokenId.Create(),
            refreshToken.UserId,
            newRefreshTokenString,
            DateTime.UtcNow.AddDays(refreshTokenExpiryDays)
        );

        await _refreshTokenRepository.AddAsync(newRefreshToken);

        var accessTokenExpiryMinutes = int.Parse(_configuration["Authentication:Jwt:ExpirationMinutes"] ?? "30");

        return new AuthResponseDto
        {
            AccessToken = newAccessToken,
            RefreshToken = newRefreshTokenString,
            AccessTokenExpiresIn = accessTokenExpiryMinutes * 60,
            RefreshTokenExpiresIn = refreshTokenExpiryDays * 24 * 60 * 60,
            User = userDto
        };
    }

    public async Task RevokeRefreshTokenAsync(string refreshTokenString)
    {
        var refreshToken = await _refreshTokenRepository.GetByTokenAsync(refreshTokenString);

        if (refreshToken == null)
        {
            return;
        }

        refreshToken.Revoke();
        await _refreshTokenRepository.UpdateAsync(refreshToken);
    }

    public async Task RevokeAllUserTokensAsync(string userId)
    {
        await _refreshTokenRepository.RevokeAllUserTokensAsync(new UserId(userId));
    }
}
