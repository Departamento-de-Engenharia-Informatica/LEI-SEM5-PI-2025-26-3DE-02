namespace Domain.Auth;

using Domain.Shared;

public class ActivationToken : Entity<ActivationTokenId>, IAggregateRoot
{
    public UserId UserId { get; private set; } = null!;
    public string Token { get; private set; } = string.Empty;
    public DateTime ExpiresAt { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public bool IsUsed { get; private set; }
    public DateTime? UsedAt { get; private set; }

    protected ActivationToken() { }

    public ActivationToken(ActivationTokenId id, UserId userId, string token, DateTime expiresAt)
    {
        Id = id ?? throw new ArgumentNullException(nameof(id));
        UserId = userId ?? throw new ArgumentNullException(nameof(userId));
        Token = token ?? throw new ArgumentNullException(nameof(token));
        ExpiresAt = expiresAt;
        CreatedAt = DateTime.UtcNow;
        IsUsed = false;
    }

    public bool IsExpired() => DateTime.UtcNow >= ExpiresAt;

    public bool IsValid() => !IsUsed && !IsExpired();

    public void MarkAsUsed()
    {
        IsUsed = true;
        UsedAt = DateTime.UtcNow;
    }
}
