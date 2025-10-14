namespace Domain.ShippingAgent;

using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
    
public class Organization
{
    [RegularExpression(@"^[A-Za-z0-9]{1,10}$", 
        ErrorMessage = "Id must be alphanumeric and up to 10 characters long")]
    public string Id { get; set; }
    public string LegalName { get; set; }
    public string AlternativeName { get; set; }
    public Address Address { get; set; }
    public TaxNumber TaxNumber { get; set; }
    public List<Representative> Representatives { get; set; }
    
    public Organization() { }

    public Organization(string id, string legalName, string alternativeName, Address address, TaxNumber taxNumber, List<Representative> representatives)
    {
        if (string.IsNullOrWhiteSpace(id) || id.Length > 10 || !System.Text.RegularExpressions.Regex.IsMatch(id, @"^[A-Za-z0-9]{1,10}$"))
            throw new ArgumentException("Id must be alphanumeric and up to 10 characters long", nameof(id));
        if (string.IsNullOrWhiteSpace(legalName))
            throw new ArgumentException("Legal name cannot be empty", nameof(legalName));
        if (string.IsNullOrWhiteSpace(alternativeName))
            throw new ArgumentException("Alternative name cannot be empty", nameof(alternativeName));
        Id = id;
        LegalName = legalName;
        AlternativeName = alternativeName;
        Address = address ?? throw new ArgumentNullException(nameof(address));
        TaxNumber = taxNumber ?? throw new ArgumentNullException(nameof(taxNumber));
        Representatives = representatives;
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