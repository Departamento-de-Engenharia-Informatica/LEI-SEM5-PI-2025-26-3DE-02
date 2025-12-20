using Domain.PrivacyPolicy;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.PrivacyPolicy;

public class PrivacyPolicyRepository : IPrivacyPolicyRepository
{
    private readonly ApplicationDbContext _context;

    public PrivacyPolicyRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<Domain.PrivacyPolicy.PrivacyPolicy?> GetCurrentAsync()
    {
        return await _context.PrivacyPolicies
            .OrderByDescending(p => p.Version)
            .FirstOrDefaultAsync();
    }

    public async Task<Domain.PrivacyPolicy.PrivacyPolicy?> GetByVersionAsync(int version)
    {
        return await _context.PrivacyPolicies
            .FirstOrDefaultAsync(p => p.Version == version);
    }

    public async Task<List<Domain.PrivacyPolicy.PrivacyPolicy>> GetHistoryAsync()
    {
        return await _context.PrivacyPolicies
            .OrderByDescending(p => p.Version)
            .ToListAsync();
    }

    public async Task<Domain.PrivacyPolicy.PrivacyPolicy> AddAsync(Domain.PrivacyPolicy.PrivacyPolicy policy)
    {
        await _context.PrivacyPolicies.AddAsync(policy);
        await _context.SaveChangesAsync();
        return policy;
    }
}
