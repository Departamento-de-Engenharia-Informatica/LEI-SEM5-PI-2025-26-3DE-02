namespace Domain.Resource;

public record CraneCapacity : OperationalCapacity
{
    public int ContainersPerHour { get; }

    public CraneCapacity(int containersPerHour)
    {
        if (containersPerHour <= 0)
            throw new ArgumentException("Containers per hour must be positive.");

        if (containersPerHour > 1000)
            throw new ArgumentException("Containers per hour cannot exceed 1000");

        ContainersPerHour = containersPerHour;
    }

    public override string GetDescription() => $"{ContainersPerHour} containers/hour";

}