using Domain.Auth;
using Domain.Common;
using Domain.PrivacyPolicy;

namespace Application.PrivacyPolicy;

public class PrivacyPolicyService : IPrivacyPolicyService
{
    private readonly IPrivacyPolicyRepository _policyRepository;
    private readonly IUserRepository _userRepository;

    public PrivacyPolicyService(IPrivacyPolicyRepository policyRepository, IUserRepository userRepository)
    {
        _policyRepository = policyRepository;
        _userRepository = userRepository;
    }

    public async Task<PrivacyPolicyDto?> GetCurrentAsync()
    {
        var policy = await _policyRepository.GetCurrentAsync();
        return policy == null ? null : Map(policy);
    }

    public async Task<List<PrivacyPolicyHistoryItemDto>> GetHistoryAsync()
    {
        var policies = await _policyRepository.GetHistoryAsync();
        return policies
            .Select(p => new PrivacyPolicyHistoryItemDto(p.Version, p.PublishedAt, p.CreatedAt))
            .ToList();
    }

    public async Task<PrivacyPolicyDto> PublishAsync(PublishPrivacyPolicyRequestDto request)
    {
        if (string.IsNullOrWhiteSpace(request.Content))
            throw new BadRequestHttpException("Privacy policy content is required");

        var current = await _policyRepository.GetCurrentAsync();
        var nextVersion = (current?.Version ?? 0) + 1;

        var policy = new Domain.PrivacyPolicy.PrivacyPolicy(nextVersion, request.Content);
        await _policyRepository.AddAsync(policy);

        return Map(policy);
    }

    public async Task<PrivacyPolicyStatusDto> GetStatusAsync(string userId)
    {
        var user = await _userRepository.GetByIdAsync(new UserId(userId))
            ?? throw new NotFoundHttpException("User not found");

        return await BuildStatusAsync(user);
    }

    public async Task AcknowledgeAsync(string userId, int version)
    {
        var user = await _userRepository.GetByIdAsync(new UserId(userId))
            ?? throw new NotFoundHttpException("User not found");

        var policy = await _policyRepository.GetByVersionAsync(version)
            ?? throw new NotFoundHttpException("Privacy policy version not found");

        user.AcknowledgePrivacyPolicy(policy.Version);
        await _userRepository.UpdateAsync(user);
    }

    private async Task<PrivacyPolicyStatusDto> BuildStatusAsync(User user)
    {
        var policy = await _policyRepository.GetCurrentAsync();
        if (policy == null)
            return PrivacyPolicyStatusDto.Empty();

        var requiresAcknowledgement = !user.LastAcknowledgedPrivacyPolicyVersion.HasValue ||
                                      user.LastAcknowledgedPrivacyPolicyVersion.Value < policy.Version;

        return new PrivacyPolicyStatusDto(
            policy.Version,
            user.LastAcknowledgedPrivacyPolicyVersion,
            requiresAcknowledgement,
            policy.PublishedAt
        );
    }

    private static PrivacyPolicyDto Map(Domain.PrivacyPolicy.PrivacyPolicy policy)
    {
        return new PrivacyPolicyDto(policy.Version, policy.Content, policy.PublishedAt, policy.CreatedAt);
    }
}
