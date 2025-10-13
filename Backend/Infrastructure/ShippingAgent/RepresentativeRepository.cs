using Domain.ShippingAgent;
using Microsoft.EntityFrameworkCore;
using Domain.Shared;

namespace Infrastructure.ShippingAgent;

public class RepresentativeRepository(ApplicationDbContext context) : IRepresentativeRepository
{
    public async Task<List<Representative>> GetRepresentatives()
    {
        return await context.Representatives
            .Include(r => r.ShippingAgentOrganization)
            .ToListAsync();
    }
    
    public async Task<Representative?> GetRepresentativeById(int id)
    {
        return await context.Representatives
            .Include(r => r.ShippingAgentOrganization)
            .FirstOrDefaultAsync(r => r.Id == id);
    }
    
    public async Task RegisterRepresentative(Representative representative)
    {
        context.Representatives.Add(representative);
        await context.SaveChangesAsync();
    }
    
    public async Task SaveChangesAsync()
    {
        await context.SaveChangesAsync();
    }
    
    public async Task<bool> RepresentativeExists(int citizenId, Email email, Phone phoneNumber)
    {
        return await context.Representatives
            .AnyAsync(r => 
                (r.CitizenId == citizenId || r.Email.Value == email.Value || r.PhoneNumber.Value == phoneNumber.Value));
    }
    
    public async Task<bool> RepresentativeExists(int id, int citizenId, Email email, Phone phoneNumber)
    {
        return await context.Representatives
            .AnyAsync(r => 
                r.Id != id && (r.CitizenId == citizenId || r.Email.Value == email.Value || r.PhoneNumber.Value == phoneNumber.Value));
    }
}