namespace Domain.ShippingAgent;
using Shared;

public class Representative
{
    public int Id { get; private set; }
    public int CitizenId { get; private set; }
    public string? Name { get; private set; }
    public string? Nationality { get; private set; }
    public Email? Email { get; private set; }
    public Phone? PhoneNumber { get; private set; }
    public string? ShippingAgentOrganizationId { get; private set; }
    public Organization ShippingAgentOrganization { get; private set; } = null!;
    public RepresentativeStatus Status { get; private set; } = RepresentativeStatus.Active;
    
    protected Representative() { }

    public Representative(
        int citizenId,
        string name, 
        string nationality,
        Email email, 
        Phone phoneNumber,
        string? shippingAgentOrganizationId = null)
    {
        Update(citizenId, name, nationality, email, phoneNumber, shippingAgentOrganizationId);
    }

    public void Update(
        int citizenId,
        string name, 
        string nationality,
        Email email, 
        Phone phoneNumber,
        string? shippingAgentOrganizationId)
    {
        if(citizenId <= 0)
            throw new ArgumentException("Citizen ID is required and must be positive", nameof(citizenId));
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));
        if(string.IsNullOrWhiteSpace(nationality))
            throw new ArgumentException("Nationality is required", nameof(nationality));

        CitizenId = citizenId;
        Name = name;
        Nationality = nationality;
        Email = email ?? throw new ArgumentNullException(nameof(email), "Email is required");
        PhoneNumber = phoneNumber ?? throw new ArgumentNullException(nameof(phoneNumber), "Phone number is required");
        ShippingAgentOrganizationId = shippingAgentOrganizationId;
    }
    
    public void Deactivate()
    {
        Status = RepresentativeStatus.Inactive;
    }
    
    public void Activate()
    {
        Status = RepresentativeStatus.Active;
    }
    
    public void AssignToOrganization(Organization organization)
    {
        ShippingAgentOrganization = organization ?? throw new ArgumentNullException(nameof(organization), "Organization is required");
        ShippingAgentOrganizationId = organization.Id;
    }
    public void RemoveFromOrganization()
    {
        ShippingAgentOrganization = null!;
        ShippingAgentOrganizationId = null;
    }
}