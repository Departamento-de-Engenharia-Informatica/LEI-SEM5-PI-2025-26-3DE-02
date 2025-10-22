using Domain.Vessel;

namespace Domain.Dock;

public class Dock
{
    public int Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public DockLocation Location { get; private set; } = null!;
    public double Length { get; private set; }
    public double Depth { get; private set; }
    public double MaxDraft { get; private set; }
    public int NumberOfSTSCranes { get; private set; }

    public List<VesselType> AllowedVesselTypes { get; private set; } = new();

    private Dock() { }

    public Dock(string name, DockLocation location, double length, double depth, double maxDraft,
        int numberOfSTSCranes, List<VesselType> allowedVesselTypes)
    {
        Update(name, location, length, depth, maxDraft, numberOfSTSCranes, allowedVesselTypes);
    }

    public void Update(string name, DockLocation location, double length, double depth, double maxDraft,
        int numberOfSTSCranes, List<VesselType> allowedVesselTypes)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Dock name is required", nameof(name));
        if (location == null)
            throw new ArgumentException("Location is required", nameof(location));
        if (length <= 0)
            throw new ArgumentException("Length must be positive", nameof(length));
        if (depth <= 0)
            throw new ArgumentException("Depth must be positive", nameof(depth));
        if (maxDraft <= 0)
            throw new ArgumentException("Max draft must be positive", nameof(maxDraft));
        if (numberOfSTSCranes <= 0)
            throw new ArgumentException("Number of STS cranes must be positive", nameof(numberOfSTSCranes));

        // Validate vessel type compatibility with dock physical constraints
        if (allowedVesselTypes != null && allowedVesselTypes.Any())
        {
            ValidateVesselTypeCompatibility(allowedVesselTypes, length, depth, maxDraft);
        }

        Name = name;
        Location = location;
        Length = length;
        Depth = depth;
        MaxDraft = maxDraft;
        NumberOfSTSCranes = numberOfSTSCranes;
        AllowedVesselTypes = allowedVesselTypes ?? new List<VesselType>();
    }

    /// <summary>
    /// Validates that all vessel types in the list are physically compatible with the dock's constraints.
    /// A vessel type is compatible if its measurements do not exceed the dock's physical limitations.
    /// </summary>
    private void ValidateVesselTypeCompatibility(List<VesselType> vesselTypes, double dockLength, double dockDepth, double dockMaxDraft)
    {
        var incompatibleVessels = new List<string>();

        foreach (var vesselType in vesselTypes)
        {
            var reasons = new List<string>();

            // Check if vessel length exceeds dock length
            if (vesselType.Measurements.Length > dockLength)
            {
                reasons.Add($"vessel length ({vesselType.Measurements.Length}m) > dock length ({dockLength}m)");
            }

            // Check if vessel beam exceeds dock depth (beam is the width of the vessel)
            if (vesselType.Measurements.Beam > dockDepth)
            {
                reasons.Add($"vessel beam ({vesselType.Measurements.Beam}m) > dock depth ({dockDepth}m)");
            }

            // Check if vessel draft exceeds dock max draft
            if (vesselType.Measurements.Draft > dockMaxDraft)
            {
                reasons.Add($"vessel draft ({vesselType.Measurements.Draft}m) > dock max draft ({dockMaxDraft}m)");
            }

            if (reasons.Any())
            {
                incompatibleVessels.Add($"{vesselType.Name} (ID: {vesselType.Id.AsInt()}): {string.Join(", ", reasons)}");
            }
        }

        if (incompatibleVessels.Any())
        {
            throw new ArgumentException(
                $"The following vessel types are incompatible with the dock's physical constraints:\n" +
                string.Join("\n", incompatibleVessels));
        }
    }
}