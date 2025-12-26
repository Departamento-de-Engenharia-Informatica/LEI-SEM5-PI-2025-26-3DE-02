namespace Domain.Auth;

using Domain.Shared;

public class UserCredential : Entity<UserCredentialId>, IAggregateRoot
{
    public UserId UserId { get; private set; } = null!;
    public AuthProvider Provider { get; private set; }
    public string ExternalId { get; private set; } = string.Empty;
    public string? PasswordHash { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    protected UserCredential() { }

    public UserCredential(UserCredentialId id, UserId userId, AuthProvider provider, string externalId)
    {
        Id = id ?? throw new ArgumentNullException(nameof(id));
        UserId = userId ?? throw new ArgumentNullException(nameof(userId));
        Provider = provider;
        ExternalId = externalId ?? throw new ArgumentNullException(nameof(externalId));
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public UserCredential(UserCredentialId id, UserId userId, string passwordHash)
    {
        Id = id ?? throw new ArgumentNullException(nameof(id));
        UserId = userId ?? throw new ArgumentNullException(nameof(userId));
        Provider = AuthProvider.Local;
        ExternalId = string.Empty;
        PasswordHash = passwordHash ?? throw new ArgumentNullException(nameof(passwordHash));
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdatePasswordHash(string passwordHash)
    {
        if (Provider != AuthProvider.Local)
            throw new InvalidOperationException("Cannot update password for non-local authentication");
        
        PasswordHash = passwordHash ?? throw new ArgumentNullException(nameof(passwordHash));
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdateExternalId(string externalId)
    {
        if (Provider == AuthProvider.Local)
            throw new InvalidOperationException("Cannot update external ID for local authentication");
        
        ExternalId = externalId ?? throw new ArgumentNullException(nameof(externalId));
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdateUserId(UserId userId)
    {
        UserId = userId ?? throw new ArgumentNullException(nameof(userId));
        UpdatedAt = DateTime.UtcNow;
    }
}

