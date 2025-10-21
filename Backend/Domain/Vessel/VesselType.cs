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
        if (measurements == null)
            throw new ArgumentNullException(nameof(measurements));
        if (dimensions == null)
            throw new ArgumentNullException(nameof(dimensions));
        
        var maxPossible = dimensions.MaxNumberOfBays * 
                          dimensions.MaxNumberOfRows * dimensions.MaxNumberOfTiers;
        if (capacity > maxPossible)
            throw new ArgumentException("Capacity exceeds possible container slots based on dimensions.");

        Name = name;
        Description = description;
        Capacity = capacity;
        Dimensions = dimensions;
        Measurements = measurements;
    }
}