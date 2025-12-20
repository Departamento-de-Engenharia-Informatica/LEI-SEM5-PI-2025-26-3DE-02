namespace Domain.PrivacyPolicy;

public interface IPrivacyPolicyRepository
{
    Task<PrivacyPolicy?> GetCurrentAsync();
    Task<PrivacyPolicy?> GetByVersionAsync(int version);
    Task<List<PrivacyPolicy>> GetHistoryAsync();
    Task<PrivacyPolicy> AddAsync(PrivacyPolicy policy);
}
