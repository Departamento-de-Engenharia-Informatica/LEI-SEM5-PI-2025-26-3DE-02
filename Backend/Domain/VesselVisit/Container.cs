using Domain.Shared;

namespace Domain.VesselVisit;

public class Container : Entity<ContainerEntityId>
{
    public ContainerID ContainerID { get; private set; } = null!;
    public string CargoDescription { get; private set; } = null!;
    public CargoType CargoType { get; private set; }
    public int Bay { get; private set; }
    public int Row { get; private set; }
    public int Tier { get; private set; }
    
    public CargoManifestId? CargoManifestId { get; private set; }
    
    private Container() { }

    public Container(ContainerID containerID, string cargoDescription, CargoType cargoType, int bay, int row, int tier)
    {
        if (string.IsNullOrWhiteSpace(cargoDescription))
            throw new ArgumentException("Cargo description is required.", nameof(cargoDescription));

        if (bay <= 0)
            throw new ArgumentException("Bay must be a positive number.", nameof(bay));

        if (row <= 0)
            throw new ArgumentException("Row must be a positive number.", nameof(row));

        if (tier <= 0)
            throw new ArgumentException("Tier must be a positive number.", nameof(tier));

        ContainerID = containerID ?? throw new ArgumentNullException(nameof(containerID));
        CargoDescription = cargoDescription;
        CargoType = cargoType;
        Bay = bay;
        Row = row;
        Tier = tier;
    }

    public bool IsHazardous()
    {
        return CargoType == CargoType.Hazmat;
    }

    public void UpdatePosition(int bay, int row, int tier)
    {
        if (bay <= 0)
            throw new ArgumentException("Bay must be a positive number.", nameof(bay));

        if (row <= 0)
            throw new ArgumentException("Row must be a positive number.", nameof(row));

        if (tier <= 0)
            throw new ArgumentException("Tier must be a positive number.", nameof(tier));

        Bay = bay;
        Row = row;
        Tier = tier;
    }
}
