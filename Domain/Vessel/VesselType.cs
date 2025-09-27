namespace Domain.Vessel;

public class VesselType
{
    public int Id { get; private set; }
    public string? Name { get; private set; }
    public string? Description { get; private set; }
    public int Capacity { get; private set; }
    public int MaxNumberOfRows { get; private set; }
    public int MaxNumberOfBays { get; private set; }
    public int MaxNumberOfTiers { get; private set; }

    public VesselType(
        string name,
        string description,
        int capacity,
        int maxNumberOfRows,
        int maxNumberOfBays,
        int maxNumberOfTiers)
    {
        Update(name,  description, capacity, maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers);
    }

    public void Update(
        string name,
        string description,
        int capacity,
        int maxNumberOfRows,
        int maxNumberOfBays,
        int maxNumberOfTiers)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));
        if (string.IsNullOrWhiteSpace(description))
            throw new ArgumentException("Description is required", nameof(description));
        if (capacity <= 0)
            throw new ArgumentException("Capacity must be positive", nameof(capacity));
        if (maxNumberOfRows <= 0)
            throw new ArgumentException("Max number of rows must be positive", nameof(maxNumberOfRows));
        if (maxNumberOfBays <= 0)
            throw new ArgumentException("Max number of bays must be positive", nameof(maxNumberOfBays));
        if (maxNumberOfTiers <= 0)
            throw new ArgumentException("Max number of tiers must be positive", nameof(maxNumberOfTiers));

        Name = name;
        Description = description;
        Capacity = capacity;
        MaxNumberOfRows = maxNumberOfRows;
        MaxNumberOfBays = maxNumberOfBays;
        MaxNumberOfTiers = maxNumberOfTiers;
    }
}