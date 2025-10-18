using Domain.Shared;

namespace Domain.Vessel;

public class VesselType : Entity<VesselTypeId>, IAggregateRoot
{
    public string Name { get; private set; }
    public string Description { get; private set; }
    public int Capacity { get; private set; }
    public VesselDimensions Dimensions { get; private set; }
    public VesselMeasurements Measurements { get; private set; }
    
    protected VesselType() { }
    
    public VesselType(
        string name,
        string description,
        int capacity,
        VesselDimensions dimensions,
        VesselMeasurements measurements)
    {
        Dimensions = dimensions;
        Update(name,  description, capacity, dimensions, measurements);
    }

    public void Update(
        string name,
        string description,
        int capacity,
        VesselDimensions dimensions,
        VesselMeasurements measurements)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));
        if (string.IsNullOrWhiteSpace(description))
            throw new ArgumentException("Description is required", nameof(description));
        if (capacity <= 0)
            throw new ArgumentException("Capacity must be positive", nameof(capacity));

        Name = name;
        Description = description;
        Capacity = capacity;
        Dimensions = dimensions ?? throw new ArgumentNullException(nameof(dimensions));
        Measurements = measurements ?? throw new ArgumentNullException(nameof(measurements));
    }
}