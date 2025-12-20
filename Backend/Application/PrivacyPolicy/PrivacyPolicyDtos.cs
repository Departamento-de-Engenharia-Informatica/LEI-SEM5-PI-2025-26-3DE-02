namespace Application.PrivacyPolicy;

public record PrivacyPolicyDto(int Version, string Content, DateTime PublishedAt, DateTime CreatedAt);

public record PrivacyPolicyHistoryItemDto(int Version, DateTime PublishedAt, DateTime CreatedAt);

public record PublishPrivacyPolicyRequestDto(string Content);

public record PrivacyPolicyStatusDto(
    int? CurrentVersion,
    int? LastAcknowledgedVersion,
    bool RequiresAcknowledgement,
    DateTime? PublishedAt)
{
    public static PrivacyPolicyStatusDto Empty() => new(null, null, false, null);
}

public record AcknowledgePrivacyPolicyRequestDto(int Version);
