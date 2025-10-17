namespace Domain.Vessel;

using ShippingAgent;
using Shared;

public class VesselRecord : Entity<Imo>, IAggregateRoot
{
    public string? Name { get; private set; }
    public OrganizationId VesselOwnerId { get; private set; }
    public Organization VesselOwner { get; private set; } = null!;
    public VesselTypeId VesselTypeId { get; private set; }
    public VesselType VesselType { get; private set; } = null!;

    protected VesselRecord()
    {
    }

    public VesselRecord(
        Imo imoNumber,
        string name,
        VesselTypeId typeId,
        OrganizationId vesselOwnerId)
    {
        Id = imoNumber;
        Update(name, typeId, vesselOwnerId);
    }

    public void Update(
        string name,
        VesselTypeId typeId,
        OrganizationId vesselOwnerId)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));
        if (Id is null)
            throw new ArgumentNullException(nameof(Id));

        Name = name;
        VesselTypeId = typeId;
        VesselOwnerId = vesselOwnerId;
    }
}