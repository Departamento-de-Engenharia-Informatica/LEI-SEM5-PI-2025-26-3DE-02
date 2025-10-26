using Domain.Resource;

namespace Domain.Tests.Resource;

public class CraneCapacityTests
{
    [Theory]
    [InlineData(1)]
    [InlineData(50)]
    [InlineData(100)]
    [InlineData(500)]
    [InlineData(1000)]
    public void Constructor_WhenValidContainersPerHour_ShouldCreateInstanceWithCorrectValue(
        int containersPerHour)
    {
        // Act
        var capacity = new CraneCapacity(containersPerHour);

        // Assert
        Assert.NotNull(capacity);
        Assert.Equal(containersPerHour, capacity.ContainersPerHour);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(-100)]
    public void Constructor_WhenContainersPerHourIsNotPositive_ShouldThrowArgumentException(
        int containersPerHour)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new CraneCapacity(containersPerHour));
        
        Assert.Contains("must be positive", exception.Message);
    }

    [Theory]
    [InlineData(1001)]
    [InlineData(2000)]
    [InlineData(10000)]
    public void Constructor_WhenContainersPerHourExceeds1000_ShouldThrowArgumentException(
        int containersPerHour)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new CraneCapacity(containersPerHour));
        
        Assert.Contains("cannot exceed 1000", exception.Message);
    }

    [Theory]
    [InlineData(50, "50 containers/hour")]
    [InlineData(100, "100 containers/hour")]
    [InlineData(500, "500 containers/hour")]
    public void GetDescription_ShouldReturnFormattedString(
        int containersPerHour, string expected)
    {
        // Arrange
        var capacity = new CraneCapacity(containersPerHour);

        // Act
        var result = capacity.GetDescription();

        // Assert
        Assert.Equal(expected, result);
    }
}
