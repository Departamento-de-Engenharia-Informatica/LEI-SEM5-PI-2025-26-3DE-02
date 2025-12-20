namespace Application.PrivacyPolicy;

public interface IPrivacyPolicyService
{
    Task<PrivacyPolicyDto?> GetCurrentAsync();
    Task<List<PrivacyPolicyHistoryItemDto>> GetHistoryAsync();
    Task<PrivacyPolicyDto> PublishAsync(PublishPrivacyPolicyRequestDto request);
    Task<PrivacyPolicyStatusDto> GetStatusAsync(string userId);
    Task AcknowledgeAsync(string userId, int version);
}
