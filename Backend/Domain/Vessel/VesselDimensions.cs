using Domain.Shared;

namespace Domain.Vessel;

public class VesselDimensions : IValueObject
{
    public int MaxNumberOfRows { get; }
    public int MaxNumberOfBays { get; }
    public int MaxNumberOfTiers { get; }

    protected VesselDimensions() { }
    public VesselDimensions(
        int maxNumberOfRows,
        int maxNumberOfBays,
        int maxNumberOfTiers)
    {
        if (maxNumberOfRows <= 0) 
            throw new ArgumentException("Max number of rows must be positive", nameof(maxNumberOfRows));
        if (maxNumberOfBays <= 0) 
            throw new ArgumentException("Max number of bays must be positive", nameof(maxNumberOfBays));
        if (maxNumberOfTiers <= 0) 
            throw new ArgumentException("Max number of tiers must be positive", nameof(maxNumberOfTiers));
        
        MaxNumberOfRows = maxNumberOfRows;
        MaxNumberOfBays = maxNumberOfBays;
        MaxNumberOfTiers = maxNumberOfTiers;
    }
}