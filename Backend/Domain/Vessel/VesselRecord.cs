namespace Domain.Vessel;
using Domain.ShippingAgent;
public class VesselRecord
{
    public Imo ImoNumber { get; private set; }
    public string? Name { get; private set; }
    public string VesselOwnerId { get; private set; }
    public Organization VesselOwner { get; private set; } = null!;
    public int VesselTypeId { get; private set; }
    public VesselType VesselType { get; private set; } = null!;
    
    protected VesselRecord() { }

    public VesselRecord(
        Imo imoNumber,
        string name,
        int typeId,
        string vesselOwnerId)
    {
        ImoNumber = imoNumber;
        Update(name, typeId, vesselOwnerId);
    }

    public void Update(
        string name, 
        int typeId, 
        string vesselOwnerId)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));
        if (ImoNumber == null)
            throw new ArgumentNullException(nameof(ImoNumber));
        
        Name = name;
        VesselTypeId = typeId;
        VesselOwnerId = vesselOwnerId;
    }
}