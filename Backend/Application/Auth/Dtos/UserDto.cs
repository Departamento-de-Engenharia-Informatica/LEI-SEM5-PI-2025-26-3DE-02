using Domain.Auth;

namespace Application.Auth.Dtos;

public class UserDto
{
    public string Id { get; set; }
    public string GoogleId { get; set; }
    public string Email { get; set; }
    public string Name { get; set; }
    public string Role { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public bool IsActive { get; set; }

    public static UserDto FromDomain(User user)
    {
        return new UserDto
        {
            Id = user.Id.AsString(),
            GoogleId = user.GoogleId,
            Email = user.Email,
            Name = user.Name,
            Role = user.Role.ToString(),
            CreatedAt = user.CreatedAt,
            LastLoginAt = user.LastLoginAt,
            IsActive = user.IsActive
        };
    }
}
