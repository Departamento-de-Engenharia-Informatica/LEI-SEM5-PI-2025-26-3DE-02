namespace Domain.Resource;

public class CraneCapacity : OperationalCapacity
{
    public int ContainersPerHour { get; private set; }

    private CraneCapacity() { }

    public CraneCapacity(int containersPerHour)
    {
        if (containersPerHour <= 0)
            throw new ArgumentException("Containers per hour must be positive.");

        if (containersPerHour > 1000)
            throw new ArgumentException("Containers per hour cannot exceed 1000");

        ContainersPerHour = containersPerHour;
    }

    public override string GetDescription() => $"{ContainersPerHour} containers/hour";

    public override bool Equals(OperationalCapacity? other)
    {
        return other is CraneCapacity crane && ContainersPerHour == crane.ContainersPerHour;
    }

    public override int GetHashCode() => ContainersPerHour.GetHashCode();


}