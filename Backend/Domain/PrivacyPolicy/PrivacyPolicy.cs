using Domain.Shared;

namespace Domain.PrivacyPolicy;

public class PrivacyPolicy : Entity<PrivacyPolicyId>, IAggregateRoot
{
    public int Version { get; private set; }
    public string Content { get; private set; } = string.Empty;
    public DateTime PublishedAt { get; private set; }
    public DateTime CreatedAt { get; private set; }

    private PrivacyPolicy() { }

    public PrivacyPolicy(int version, string content)
    {
        if (string.IsNullOrWhiteSpace(content))
            throw new ArgumentException("Content is required", nameof(content));

        Version = version;
        Content = content.Trim();
        PublishedAt = DateTime.UtcNow;
        CreatedAt = DateTime.UtcNow;
    }
}
