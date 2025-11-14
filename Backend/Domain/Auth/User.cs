namespace Domain.Auth;

using Domain.Shared;

public class User : Entity<UserId>, IAggregateRoot
{
    public string GoogleId { get; private set; }
    public string Email { get; private set; }
    public string Name { get; private set; }
    public Role Role { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }
    public DateTime? LastLoginAt { get; private set; }
    public bool IsActive { get; private set; }

    protected User() { }

    public User(UserId id, string googleId, string email, string name, Role role = Role.NoPermission)
    {
        Id = id ?? throw new ArgumentNullException(nameof(id));
        GoogleId = googleId ?? throw new ArgumentNullException(nameof(googleId));
        Email = email ?? throw new ArgumentNullException(nameof(email));
        Name = name ?? throw new ArgumentNullException(nameof(name));
        Role = role;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
        IsActive = true;
    }

    public User(UserId id, string googleId, string email, string name, Role role, bool isActive)
    {
        Id = id ?? throw new ArgumentNullException(nameof(id));
        GoogleId = googleId ?? throw new ArgumentNullException(nameof(googleId));
        Email = email ?? throw new ArgumentNullException(nameof(email));
        Name = name ?? throw new ArgumentNullException(nameof(name));
        Role = role;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
        IsActive = isActive;
    }

    public void UpdateRole(Role newRole)
    {
        Role = newRole;
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdateProfile(string name, string email)
    {
        Name = name ?? throw new ArgumentNullException(nameof(name));
        Email = email ?? throw new ArgumentNullException(nameof(email));
        UpdatedAt = DateTime.UtcNow;
    }

    public void RecordLogin()
    {
        LastLoginAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Deactivate()
    {
        IsActive = false;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Reactivate()
    {
        IsActive = true;
        UpdatedAt = DateTime.UtcNow;
    }
}
