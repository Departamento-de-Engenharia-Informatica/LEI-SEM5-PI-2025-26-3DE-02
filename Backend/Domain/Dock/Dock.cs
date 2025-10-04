using Domain.Vessel;

namespace Domain.Dock;

public class Dock
{
    public int Id { get; private set; }
    public string Name { get; private set; }
    public string Location { get; private set; }
    public double Length { get; private set; }
    public double Depth { get; private set; }
    public double MaxDraft { get; private set; }

    public List<VesselType> AllowedVesselTypes { get; private set; } = new();

    private Dock() { }

    public Dock(string name, string location, double length, double depth, double maxDraft,
        List<VesselType> allowedVesselTypes)
    {
        Update(name, location, length, depth, maxDraft, allowedVesselTypes);
    }

    public void Update(string name, string location, double length, double depth, double maxDraft,
        List<VesselType> allowedVesselTypes)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Dock name is required", nameof(name));
        if (string.IsNullOrWhiteSpace(location))
            throw new ArgumentException("Location is required", nameof(location));
        if (length <= 0)
            throw new ArgumentException("Length must be positive", nameof(length));
        if (depth <= 0)
            throw new ArgumentException("Depth must be positive", nameof(depth));
        if (maxDraft <= 0)
            throw new ArgumentException("Max draft must be positive", nameof(maxDraft));

        Name = name;
        Location = location;
        Length = length;
        Depth = depth;
        MaxDraft = maxDraft;
        AllowedVesselTypes = allowedVesselTypes ?? new List<VesselType>();
    }
}