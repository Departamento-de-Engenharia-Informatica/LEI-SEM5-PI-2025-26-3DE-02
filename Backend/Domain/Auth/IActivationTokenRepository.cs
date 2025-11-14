namespace Domain.Auth;

public interface IActivationTokenRepository
{
    Task<ActivationToken?> GetByTokenAsync(string token);
    Task<ActivationToken?> GetByUserIdAsync(UserId userId);
    Task<ActivationToken> AddAsync(ActivationToken activationToken);
    Task<ActivationToken> UpdateAsync(ActivationToken activationToken);
    Task DeleteByUserIdAsync(UserId userId);
}
