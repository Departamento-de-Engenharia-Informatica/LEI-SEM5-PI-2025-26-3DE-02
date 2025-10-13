namespace Domain.ShippingAgent;

public interface IOrganizationRepository
{
    Task<List<Organization>> GetOrganizations();
    Task<Organization?> GetOrganizationById(string id);
    Task RegisterOrganization(Organization organization);
    Task SaveChangesAsync();
    Task<bool> OrganizationExists(string legalName, string alternativeName, TaxNumber taxNumber);
    Task<bool> OrganizationExists(string id, string legalName, string alternativeName, TaxNumber taxNumber);
}