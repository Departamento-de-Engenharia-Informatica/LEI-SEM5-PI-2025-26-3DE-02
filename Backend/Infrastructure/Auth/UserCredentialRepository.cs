using Domain.Auth;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Auth;

public class UserCredentialRepository : IUserCredentialRepository
{
    private readonly ApplicationDbContext _context;

    public UserCredentialRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<UserCredential?> GetByUserIdAndProviderAsync(UserId userId, AuthProvider provider)
    {
        return await _context.UserCredentials
            .FirstOrDefaultAsync(c => c.UserId == userId && c.Provider == provider);
    }

    public async Task<UserCredential?> GetByProviderAndExternalIdAsync(AuthProvider provider, string externalId)
    {
        return await _context.UserCredentials
            .FirstOrDefaultAsync(c => c.Provider == provider && c.ExternalId == externalId);
    }

    public async Task<List<UserCredential>> GetByUserIdAsync(UserId userId)
    {
        return await _context.UserCredentials
            .Where(c => c.UserId == userId)
            .ToListAsync();
    }

    public async Task<UserCredential> AddAsync(UserCredential credential)
    {
        await _context.UserCredentials.AddAsync(credential);
        await _context.SaveChangesAsync();
        return credential;
    }

    public async Task<UserCredential> UpdateAsync(UserCredential credential)
    {
        _context.UserCredentials.Update(credential);
        await _context.SaveChangesAsync();
        return credential;
    }

    public async Task DeleteAsync(UserCredentialId id)
    {
        var credential = await _context.UserCredentials.FindAsync(id);
        if (credential != null)
        {
            _context.UserCredentials.Remove(credential);
            await _context.SaveChangesAsync();
        }
    }

    public async Task DeleteByUserIdAsync(UserId userId)
    {
        var credentials = await GetByUserIdAsync(userId);
        _context.UserCredentials.RemoveRange(credentials);
        await _context.SaveChangesAsync();
    }
}
