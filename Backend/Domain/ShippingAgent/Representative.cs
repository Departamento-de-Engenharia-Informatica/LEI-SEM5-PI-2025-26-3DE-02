namespace Domain.ShippingAgent;
using Shared;
using Domain.Auth;

public class Representative : Entity<CitizenId>, IAggregateRoot
{
    public string Name { get; private set; }
    public string Nationality { get; private set; }
    public Email Email { get; private set; }
    public Phone PhoneNumber { get; private set; }
    public OrganizationId? ShippingAgentOrganizationId { get; private set; }
    public Organization ShippingAgentOrganization { get; private set; } = null!;
    public RepresentativeStatus Status { get; private set; } = RepresentativeStatus.Active;
    public UserId? UserId { get; private set; }
    
    protected Representative() { }

    public Representative(
        CitizenId citizenId,
        string name, 
        string nationality,
        Email email, 
        Phone phoneNumber,
        OrganizationId? shippingAgentOrganizationId = null,
        UserId? userId = null)
    {
        Id = citizenId;
        UserId = userId;
        Update(name, nationality, email, phoneNumber, shippingAgentOrganizationId);
    }

    public void Update(
        string name, 
        string nationality,
        Email email, 
        Phone phoneNumber,
        OrganizationId? shippingAgentOrganizationId)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));
        if(string.IsNullOrWhiteSpace(nationality))
            throw new ArgumentException("Nationality is required", nameof(nationality));
        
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
    
    public void LinkToUser(UserId userId)
    {
        UserId = userId ?? throw new ArgumentNullException(nameof(userId), "User ID is required");
    }
    
    public void UnlinkFromUser()
    {
        UserId = null;
    }
}