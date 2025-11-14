using Domain.Auth;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Auth;

public class ActivationTokenRepository : IActivationTokenRepository
{
    private readonly ApplicationDbContext _context;

    public ActivationTokenRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<ActivationToken?> GetByTokenAsync(string token)
    {
        return await _context.ActivationTokens.FirstOrDefaultAsync(t => t.Token == token);
    }

    public async Task<ActivationToken?> GetByUserIdAsync(UserId userId)
    {
        return await _context.ActivationTokens
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.CreatedAt)
            .FirstOrDefaultAsync();
    }

    public async Task<ActivationToken> AddAsync(ActivationToken activationToken)
    {
        await _context.ActivationTokens.AddAsync(activationToken);
        await _context.SaveChangesAsync();
        return activationToken;
    }

    public async Task<ActivationToken> UpdateAsync(ActivationToken activationToken)
    {
        _context.ActivationTokens.Update(activationToken);
        await _context.SaveChangesAsync();
        return activationToken;
    }

    public async Task DeleteByUserIdAsync(UserId userId)
    {
        var tokens = await _context.ActivationTokens
            .Where(t => t.UserId == userId)
            .ToListAsync();
        
        if (tokens.Any())
        {
            _context.ActivationTokens.RemoveRange(tokens);
            await _context.SaveChangesAsync();
        }
    }
}
