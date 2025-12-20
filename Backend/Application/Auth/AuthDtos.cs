using Domain.Auth;
using Application.PrivacyPolicy;

namespace Application.Auth;

public record AuthResponseDto(
    string AccessToken,
    string RefreshToken,
    int AccessTokenExpiresIn,
    int RefreshTokenExpiresIn,
    UserDto User,
    PrivacyPolicyStatusDto? PrivacyPolicy
);

public record UserDto(
    string Id,
    string Email,
    string Name,
    string Role,
    DateTime CreatedAt,
    DateTime? LastLoginAt,
    bool IsActive,
    int? LastAcknowledgedPrivacyPolicyVersion,
    DateTime? LastAcknowledgedPrivacyPolicyAt
)
{
    public static UserDto FromDomain(User user) => new(
        user.Id.AsString(),
        user.Email,
        user.Name,
        user.Role.ToString(),
        user.CreatedAt,
        user.LastLoginAt,
        user.IsActive,
        user.LastAcknowledgedPrivacyPolicyVersion,
        user.LastAcknowledgedPrivacyPolicyAt
    );
}

public record CreateUserDto(
    string Email,
    string Name,
    string Role
);

public record UpdateUserRoleDto(string Role);

public record RefreshTokenRequestDto(string RefreshToken);

public class TokenValidationResult
{
    public bool IsValid { get; set; }
    public string? UserId { get; set; }
    public string? Email { get; set; }
    public Role? Role { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public string? ErrorMessage { get; set; }
}

public class TokenInfo
{
    public string UserId { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public DateTime IssuedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
}

public class ActivationTokenValidationDto
{
    public required string UserId { get; set; }
    public required string Email { get; set; }
}

public class ActivationCompleteRequestDto
{
    public required string Token { get; set; }
    public required string Email { get; set; }
    public required string ExternalId { get; set; }
}

public class ActivationCompleteResponseDto
{
    public required string UserId { get; set; }
    public required string Email { get; set; }
    public required string Message { get; set; }
    public required string AccessToken { get; set; }
    public required string RefreshToken { get; set; }
    public int AccessTokenExpiresIn { get; set; }
    public int RefreshTokenExpiresIn { get; set; }
    public required UserDto User { get; set; }
    public PrivacyPolicyStatusDto? PrivacyPolicy { get; set; }
}
