namespace Domain.Auth;

public interface IUserCredentialRepository
{
    Task<UserCredential?> GetByUserIdAndProviderAsync(UserId userId, AuthProvider provider);
    Task<UserCredential?> GetByProviderAndExternalIdAsync(AuthProvider provider, string externalId);
    Task<List<UserCredential>> GetByUserIdAsync(UserId userId);
    Task<UserCredential> AddAsync(UserCredential credential);
    Task<UserCredential> UpdateAsync(UserCredential credential);
    Task DeleteAsync(UserCredentialId id);
    Task DeleteByUserIdAsync(UserId userId);
}
