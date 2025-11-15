using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using SchedulingService.Options;

namespace SchedulingService.Services;

public class JwtTokenProvider : IJwtTokenProvider
{
    private readonly IOptionsMonitor<JwtAuthOptions> _optionsMonitor;
    private readonly JwtSecurityTokenHandler _tokenHandler = new();
    private readonly object _lock = new();
    private string? _cachedToken;
    private DateTime _expiresAt;

    public JwtTokenProvider(IOptionsMonitor<JwtAuthOptions> optionsMonitor)
    {
        _optionsMonitor = optionsMonitor;
    }

    public Task<string> GetTokenAsync(CancellationToken cancellationToken = default)
    {
        var options = _optionsMonitor.CurrentValue;

        if (string.IsNullOrWhiteSpace(options.SecretKey))
            throw new InvalidOperationException("Authentication:Jwt:SecretKey is not configured for SchedulingService");

        lock (_lock)
        {
            if (!string.IsNullOrWhiteSpace(_cachedToken) && DateTime.UtcNow < _expiresAt.AddMinutes(-1))
            {
                return Task.FromResult(_cachedToken!);
            }

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, options.Subject),
                new(ClaimTypes.Email, options.Email),
                new(ClaimTypes.Role, options.Role),
                new(JwtRegisteredClaimNames.Sub, options.Subject),
                new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(options.SecretKey));
            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
            var expires = DateTime.UtcNow.AddMinutes(options.ExpirationMinutes);

            var token = new JwtSecurityToken(
                issuer: options.Issuer,
                audience: options.Audience,
                claims: claims,
                expires: expires,
                signingCredentials: credentials);

            _cachedToken = _tokenHandler.WriteToken(token);
            _expiresAt = expires;
            return Task.FromResult(_cachedToken);
        }
    }
}
