namespace Infrastructure.ShippingAgent;

using Domain.ShippingAgent;
using Microsoft.EntityFrameworkCore;

public class OrganizationRepository(ApplicationDbContext context)
    : BaseRepository<Organization, OrganizationId>(context.Organizations), IOrganizationRepository
{
    private readonly ApplicationDbContext _context = context ?? throw new ArgumentNullException(nameof(context));
    
    protected override IQueryable<Organization> ApplyIncludes(IQueryable<Organization> query)
    {
        return query
            .Include(o => o.Representatives);
    }
    
    public async Task<bool> OrganizationExists(string legalName, string alternativeName, TaxNumber taxNumber)
    {
        return await _context.Organizations
            .AnyAsync(o => o.LegalName == legalName ||
                           o.AlternativeName == alternativeName ||
                           o.TaxNumber.Value == taxNumber.Value);
    }
    public async Task<bool> OrganizationExists(OrganizationId id, string legalName, string alternativeName, TaxNumber taxNumber)
    {
        return await _context.Organizations
            .AnyAsync(o => o.Id != id && 
                           (o.LegalName == legalName ||
                            o.AlternativeName == alternativeName ||
                            o.TaxNumber.Value == taxNumber.Value));
    }
}