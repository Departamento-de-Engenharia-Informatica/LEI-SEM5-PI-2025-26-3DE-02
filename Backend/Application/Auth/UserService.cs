using Application.Auth.Dtos;
using Domain.Auth;
using Domain.Common;

namespace Application.Auth;

public class UserService : IUserService
{
    private readonly IUserRepository _userRepository;
    private readonly IActivationService _activationService;

    public UserService(IUserRepository userRepository, IActivationService activationService)
    {
        _userRepository = userRepository;
        _activationService = activationService;
    }

    public async Task<UserDto?> GetUserByIdAsync(string id)
    {
        var user = await _userRepository.GetByIdAsync(new UserId(id));
        return user != null ? UserDto.FromDomain(user) : null;
    }

    public async Task<UserDto?> GetUserByEmailAsync(string email)
    {
        var user = await _userRepository.GetByEmailAsync(email);
        return user != null ? UserDto.FromDomain(user) : null;
    }

    public async Task<List<UserDto>> GetAllUsersAsync()
    {
        var users = await _userRepository.GetAllAsync();
        return users.Select(UserDto.FromDomain).ToList();
    }

    public async Task<UserDto> UpdateUserRoleAsync(string id, string roleString)
    {
        var user = await _userRepository.GetByIdAsync(new UserId(id));
        if (user == null)
            throw new NotFoundHttpException("User not found");

        if (!Enum.TryParse<Role>(roleString, out var role))
            throw new BadRequestHttpException("Invalid role");

        var previousRole = user.Role;
        user.UpdateRole(role);
        await _userRepository.UpdateAsync(user);

        if (previousRole == Role.NoPermission && role != Role.NoPermission)
        {
            user.Deactivate();
            await _userRepository.UpdateAsync(user);
            await _activationService.CreateActivationTokenAsync(id);
        }

        return UserDto.FromDomain(user);
    }

    public async Task DeleteUserAsync(string id)
    {
        await _userRepository.DeleteAsync(new UserId(id));
    }

    public async Task<UserDto> GetOrCreateUserAsync(string googleId, string email, string name)
    {
        var user = await _userRepository.GetByGoogleIdAsync(googleId);
        
        if (user == null)
        {
            // New user - create with NoPermission role
            user = new User(new UserId(Guid.NewGuid()), googleId, email, name, Role.NoPermission);
            user = await _userRepository.AddAsync(user);
        }
        else
        {
            // Existing user - record login
            user.RecordLogin();
            await _userRepository.UpdateAsync(user);
        }

        return UserDto.FromDomain(user);
    }
}
