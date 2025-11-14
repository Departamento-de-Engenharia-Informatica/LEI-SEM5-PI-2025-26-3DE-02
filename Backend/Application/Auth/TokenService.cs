using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Application.Auth.Dtos;
using Domain.Auth;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace Application.Auth;

public class TokenService : ITokenService
{
    private readonly IConfiguration _configuration;
    private readonly JwtSecurityTokenHandler _tokenHandler;

    public TokenService(IConfiguration configuration)
    {
        _configuration = configuration;
        _tokenHandler = new JwtSecurityTokenHandler();
    }

    public async Task<Dtos.TokenValidationResult> ValidateTokenAsync(string token)
    {
        try
        {
            var jwtSettings = _configuration.GetSection("Authentication:Jwt");
            var secretKey = jwtSettings["SecretKey"];
            
            if (string.IsNullOrWhiteSpace(secretKey))
            {
                return new Dtos.TokenValidationResult 
                { 
                    IsValid = false, 
                    ErrorMessage = "JWT secret not configured" 
                };
            }

            var validationParameters = new Microsoft.IdentityModel.Tokens.TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = jwtSettings["Issuer"],
                ValidAudience = jwtSettings["Audience"],
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey)),
                ClockSkew = TimeSpan.Zero
            };

            var principal = _tokenHandler.ValidateToken(token, validationParameters, out var validatedToken);
            
            var userId = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var email = principal.FindFirst(ClaimTypes.Email)?.Value;
            var roleString = principal.FindFirst(ClaimTypes.Role)?.Value;
            
            Role? role = null;
            if (!string.IsNullOrWhiteSpace(roleString) && Enum.TryParse<Role>(roleString, out var parsedRole))
            {
                role = parsedRole;
            }

            return new Dtos.TokenValidationResult
            {
                IsValid = true,
                UserId = userId,
                Email = email,
                Role = role,
                ExpiresAt = validatedToken.ValidTo
            };
        }
        catch (SecurityTokenExpiredException)
        {
            return new Dtos.TokenValidationResult 
            { 
                IsValid = false, 
                ErrorMessage = "Token has expired" 
            };
        }
        catch (Exception ex)
        {
            return new Dtos.TokenValidationResult 
            { 
                IsValid = false, 
                ErrorMessage = $"Token validation failed: {ex.Message}" 
            };
        }
    }

    public async Task<bool> IsTokenExpiredAsync(string token)
    {
        try
        {
            var jwtToken = _tokenHandler.ReadJwtToken(token);
            return jwtToken.ValidTo < DateTime.UtcNow;
        }
        catch
        {
            return true;
        }
    }

    public async Task<TokenInfo> ParseTokenAsync(string token)
    {
        try
        {
            var jwtToken = _tokenHandler.ReadJwtToken(token);
            
            return new TokenInfo
            {
                UserId = jwtToken.Claims.FirstOrDefault(c => c.Type == ClaimTypes.NameIdentifier)?.Value ?? string.Empty,
                Email = jwtToken.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value ?? string.Empty,
                IssuedAt = jwtToken.ValidFrom,
                ExpiresAt = jwtToken.ValidTo
            };
        }
        catch
        {
            return new TokenInfo();
        }
    }

    public string GenerateAccessToken(string userId, string email, Role role)
    {
        var jwtSettings = _configuration.GetSection("Authentication:Jwt");
        var secretKey = jwtSettings["SecretKey"];
        var issuer = jwtSettings["Issuer"];
        var audience = jwtSettings["Audience"];
        var expirationMinutes = int.Parse(jwtSettings["ExpirationMinutes"] ?? "30");

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, userId),
            new Claim(ClaimTypes.Email, email),
            new Claim(ClaimTypes.Role, role.ToString()),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey!));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(expirationMinutes),
            signingCredentials: credentials
        );

        return _tokenHandler.WriteToken(token);
    }

    public string GenerateRefreshToken()
    {
        var randomBytes = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomBytes);
        return Convert.ToBase64String(randomBytes);
    }
}
