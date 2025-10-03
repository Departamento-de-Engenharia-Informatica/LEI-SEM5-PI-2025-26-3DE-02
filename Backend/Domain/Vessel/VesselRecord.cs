namespace Domain.Vessel;

public class VesselRecord
{
    public int Id { get; private set; }
    public Imo? ImoNumber { get; private set; }
    public string? Name { get; private set; }
    public string? VesselOwner { get; private set; }
    public int VesselTypeId { get; private set; }
    public VesselType VesselType { get; private set; } = null!;
    
    protected VesselRecord() { }

    public VesselRecord(
        Imo imoNumber,
        string name,
        int typeId,
        string vesselOwner)
    {
        ImoNumber = imoNumber;
        Update(name, typeId, vesselOwner);
    }

    public void Update(
        string name, 
        int typeId, 
        string vesselOwner)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));
        if (ImoNumber == null)
            throw new ArgumentNullException(nameof(ImoNumber));
        if(string.IsNullOrWhiteSpace(vesselOwner))
            throw new ArgumentException("Vessel owner is required", nameof(vesselOwner));
        
        Name = name;
        VesselTypeId = typeId;
        VesselOwner = vesselOwner;
    }
} 