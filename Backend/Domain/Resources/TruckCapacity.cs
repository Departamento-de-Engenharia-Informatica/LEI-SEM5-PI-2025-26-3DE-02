namespace Domain.Resources;

public class TruckCapacity : OperationalCapacity
{
    public int ContainersPerTrip { get; private set; }
    public int AverageSpeedKmPerHour { get; private set; }

    private TruckCapacity() { }

    public TruckCapacity(int containersPerTrip, int averageSpeedKmPerHour)
    {
        if (containersPerTrip <= 0)
            throw new ArgumentException("Containers per trip must be positive.");

        if (containersPerTrip > 10)
            throw new ArgumentException("Containers per trip cannot exceed 10.");

        if (averageSpeedKmPerHour <= 0)
            throw new ArgumentException("Average speed must be positive.");

        if (averageSpeedKmPerHour > 80)
            throw new ArgumentException("Average speed cannot exceed 80 km/h.");

        ContainersPerTrip = containersPerTrip;
        AverageSpeedKmPerHour = averageSpeedKmPerHour;
    }

    public override string GetDescription() => 
        $"{ContainersPerTrip} containers/trip, {AverageSpeedKmPerHour} km/h";

    public override bool Equals(OperationalCapacity other)
    {
        return other is TruckCapacity truck && 
               ContainersPerTrip == truck.ContainersPerTrip && 
               AverageSpeedKmPerHour == truck.AverageSpeedKmPerHour;
    }

    public override int GetHashCode() => 
        HashCode.Combine(ContainersPerTrip, AverageSpeedKmPerHour);
}