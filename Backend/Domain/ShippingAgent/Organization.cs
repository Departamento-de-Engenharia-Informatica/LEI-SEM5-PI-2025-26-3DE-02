namespace Domain.ShippingAgent;

using Shared;
    
public class Organization : Entity<OrganizationId>, IAggregateRoot
{
    public string LegalName { get; private set; }
    public string AlternativeName { get; private set; }
    public Address Address { get; private set; }
    public TaxNumber TaxNumber { get; private set; }
    public List<Representative> Representatives { get; set; }
    
    protected Organization() { }

    public Organization(
        OrganizationId id, 
        string legalName, 
        string alternativeName, 
        Address address, 
        TaxNumber taxNumber, 
        List<Representative> representatives)
    {
        Id = id;
        Representatives = representatives;
        Update(legalName, alternativeName, address, taxNumber);
    }

    public void Update(string legalName, string alternativeName, Address address, TaxNumber taxNumber)
    {
        if (string.IsNullOrWhiteSpace(legalName))
            throw new ArgumentException("Legal name cannot be empty", nameof(legalName));
        if (string.IsNullOrWhiteSpace(alternativeName))
            throw new ArgumentException("Alternative name cannot be empty", nameof(alternativeName));
        LegalName = legalName;
        AlternativeName = alternativeName;
        Address = address ?? throw new ArgumentNullException(nameof(address));
        TaxNumber = taxNumber ?? throw new ArgumentNullException(nameof(taxNumber));
    }
    
    public void AddRepresentative(Representative representative)
    {
        if (representative == null)
            throw new ArgumentNullException(nameof(representative));
    
        Representatives.Add(representative);
    }
    
    public void RemoveRepresentative(Representative representative)
    {
        if (representative == null)
            throw new ArgumentNullException(nameof(representative));
    
        Representatives.Remove(representative);
    }
}