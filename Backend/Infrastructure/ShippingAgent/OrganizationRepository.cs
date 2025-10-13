namespace Infrastructure.ShippingAgent;

using Domain.ShippingAgent;
using Microsoft.EntityFrameworkCore;

public class OrganizationRepository(ApplicationDbContext context) : IOrganizationRepository
{
    public async Task<List<Organization>> GetOrganizations()
    {
        return await context.Organizations
            .Include(o => o.Representatives)
            .ToListAsync();
    }
    
    public async Task<Organization?> GetOrganizationById(string id)
    {
        return await context.Organizations
            .Include(o => o.Representatives)
            .FirstOrDefaultAsync(o => o.Id == id);
    }
    
    public async Task RegisterOrganization(Organization organization)
    {
        context.Organizations.Add(organization);
        await context.SaveChangesAsync();
    }
    
    public async Task SaveChangesAsync()
    {
        await context.SaveChangesAsync();
    }
    
    public async Task<bool> OrganizationExists(string legalName, string alternativeName, TaxNumber taxNumber)
    {
        return await context.Organizations
            .AnyAsync(o => o.LegalName == legalName ||
                           o.AlternativeName == alternativeName ||
                           o.TaxNumber.Value == taxNumber.Value);
    }
    public async Task<bool> OrganizationExists(string id, string legalName, string alternativeName, TaxNumber taxNumber)
    {
        return await context.Organizations
            .AnyAsync(o => o.Id != id && 
                           (o.LegalName == legalName ||
                            o.AlternativeName == alternativeName ||
                            o.TaxNumber.Value == taxNumber.Value));
    }
}