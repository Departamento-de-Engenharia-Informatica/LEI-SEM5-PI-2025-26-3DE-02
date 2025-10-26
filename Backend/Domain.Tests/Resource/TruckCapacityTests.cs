using Domain.Resource;

namespace Domain.Tests.Resource;

public class TruckCapacityTests
{
    [Theory]
    [InlineData(1, 1)]
    [InlineData(1, 40)]
    [InlineData(5, 30)]
    [InlineData(10, 80)]
    public void Constructor_WhenValidParameters_ShouldCreateInstanceWithCorrectValues(
        int containersPerTrip, int averageSpeedKmPerHour)
    {
        // Act
        var capacity = new TruckCapacity(containersPerTrip, averageSpeedKmPerHour);

        // Assert
        Assert.NotNull(capacity);
        Assert.Equal(containersPerTrip, capacity.ContainersPerTrip);
        Assert.Equal(averageSpeedKmPerHour, capacity.AverageSpeedKmPerHour);
    }

    [Theory]
    [InlineData(0, 40)]
    [InlineData(-1, 40)]
    [InlineData(-5, 40)]
    public void Constructor_WhenContainersPerTripIsNotPositive_ShouldThrowArgumentException(
        int containersPerTrip, int averageSpeedKmPerHour)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new TruckCapacity(containersPerTrip, averageSpeedKmPerHour));
        
        Assert.Contains("Containers per trip must be positive", exception.Message);
    }

    [Theory]
    [InlineData(11, 40)]
    [InlineData(20, 40)]
    [InlineData(100, 40)]
    public void Constructor_WhenContainersPerTripExceeds10_ShouldThrowArgumentException(
        int containersPerTrip, int averageSpeedKmPerHour)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new TruckCapacity(containersPerTrip, averageSpeedKmPerHour));
        
        Assert.Contains("cannot exceed 10", exception.Message);
    }

    [Theory]
    [InlineData(5, 0)]
    [InlineData(5, -1)]
    [InlineData(5, -40)]
    public void Constructor_WhenAverageSpeedIsNotPositive_ShouldThrowArgumentException(
        int containersPerTrip, int averageSpeedKmPerHour)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new TruckCapacity(containersPerTrip, averageSpeedKmPerHour));
        
        Assert.Contains("Average speed must be positive", exception.Message);
    }

    [Theory]
    [InlineData(5, 81)]
    [InlineData(5, 100)]
    [InlineData(5, 200)]
    public void Constructor_WhenAverageSpeedExceeds80_ShouldThrowArgumentException(
        int containersPerTrip, int averageSpeedKmPerHour)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new TruckCapacity(containersPerTrip, averageSpeedKmPerHour));
        
        Assert.Contains("cannot exceed 80 km/h", exception.Message);
    }

    [Theory]
    [InlineData(1, 40, "1 containers/trip, 40 km/h")]
    [InlineData(5, 30, "5 containers/trip, 30 km/h")]
    [InlineData(10, 80, "10 containers/trip, 80 km/h")]
    public void GetDescription_ShouldReturnFormattedString(
        int containersPerTrip, int averageSpeedKmPerHour, string expected)
    {
        // Arrange
        var capacity = new TruckCapacity(containersPerTrip, averageSpeedKmPerHour);

        // Act
        var result = capacity.GetDescription();

        // Assert
        Assert.Equal(expected, result);
    }
}
