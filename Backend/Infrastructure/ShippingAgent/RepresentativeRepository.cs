using Domain.ShippingAgent;
using Domain.Auth;
using Microsoft.EntityFrameworkCore;
using Domain.Shared;

namespace Infrastructure.ShippingAgent;

public class RepresentativeRepository(ApplicationDbContext context)
    : BaseRepository<Representative, CitizenId>(context.Representatives), IRepresentativeRepository
{
    private readonly ApplicationDbContext _context = context ?? throw new ArgumentNullException(nameof(context));

    protected override IQueryable<Representative> ApplyIncludes(IQueryable<Representative> query)
    {
        return query
            .Include(r => r.ShippingAgentOrganization);
    }

    public async Task<bool> RepresentativeExists(CitizenId citizenId, Email email, Phone phoneNumber)
    {
        return await _context.Representatives
            .AnyAsync(r =>
                (r.Id != citizenId && 
                    (r.Email.Value == email.Value || r.PhoneNumber.Value == phoneNumber.Value)));
    }

    public async Task<Representative?> GetByUserIdAsync(UserId userId)
    {
        var query = _context.Representatives.AsQueryable();
        query = ApplyIncludes(query);
        return await query.FirstOrDefaultAsync(r => r.UserId == userId);
    }
}