using Domain.Auth;

namespace Application.Auth;

public interface IAuthenticationService
{
    Task<AuthResponseDto> AuthenticateAsync(AuthProvider provider, string externalId, string email, string name);
    Task<AuthResponseDto> RefreshTokenAsync(string refreshToken);
    Task RevokeRefreshTokenAsync(string refreshToken);
    Task RevokeAllUserTokensAsync(string userId);
    
    Task<UserDto?> GetUserByIdAsync(string id);
    Task<UserDto?> GetUserByEmailAsync(string email);
    Task<List<UserDto>> GetAllUsersAsync();
    Task<UserDto> CreateUserAsync(CreateUserDto dto);
    Task<UserDto> UpdateUserRoleAsync(string id, string roleString);
    Task DeleteUserAsync(string id);
    
    Task<string> CreateActivationTokenAsync(string userId);
    Task<ActivationTokenValidationDto> ValidateActivationTokenAsync(string token);
    Task<ActivationCompleteResponseDto> CompleteActivationAsync(ActivationCompleteRequestDto request);
    Task CancelUserActivationAsync(string id);
}
