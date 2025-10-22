namespace Domain.Vessel;

using ShippingAgent;
using Shared;

public class VesselRecord : Entity<Imo>, IAggregateRoot
{
    public string? Name { get; private set; }
    public string VesselOwner { get; private set; }
    public string VesselOperator { get; private set; }
    public VesselMeasurements Measurements { get; private set; }
    public VesselTypeId VesselTypeId { get; private set; }
    public VesselType VesselType { get; private set; } = null!;

    protected VesselRecord()
    {
    }

    public VesselRecord(
        Imo imoNumber,
        string name,
        VesselTypeId typeId,
        string vesselOwner,
        string vesselOperator,
        VesselMeasurements measurements)
    {
        Id = imoNumber;
        Update(name, typeId, vesselOwner, vesselOperator, measurements);
    }

    public void Update(
        string name,
        VesselTypeId typeId,
        string vesselOwner,
        string vesselOperator,
        VesselMeasurements measurements)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));

        Name = name;
        VesselTypeId = typeId;
        VesselOwner = vesselOwner;
        VesselOperator = vesselOperator;
        Measurements = measurements ?? throw new ArgumentNullException(nameof(measurements));
    }
}