using Application.Auth.Dtos;

namespace Application.Auth;

public interface IUserService
{
    Task<UserDto?> GetUserByIdAsync(string id);
    Task<UserDto?> GetUserByEmailAsync(string email);
    Task<List<UserDto>> GetAllUsersAsync();
    Task<UserDto> UpdateUserRoleAsync(string id, string role);
    Task DeleteUserAsync(string id);
    Task<UserDto> GetOrCreateUserAsync(string googleId, string email, string name);
}
