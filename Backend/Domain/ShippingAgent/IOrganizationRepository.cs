namespace Domain.ShippingAgent;

using Shared;

public interface IOrganizationRepository : IRepository<Organization, OrganizationId>
{
    Task<bool> OrganizationExists(string legalName, string alternativeName, TaxNumber taxNumber);
    Task<bool> OrganizationExists(OrganizationId id, string legalName, string alternativeName, TaxNumber taxNumber);
}