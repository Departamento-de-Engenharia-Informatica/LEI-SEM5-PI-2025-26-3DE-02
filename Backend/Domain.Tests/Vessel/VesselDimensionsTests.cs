namespace Domain.Tests.Vessel;

using Domain.Vessel;
using Xunit;

public class VesselDimensionsTests
{
    [Theory]
    [InlineData(10, 10, 8)]
    [InlineData(1, 1, 1)]
    [InlineData(100, 50, 20)]
    public void Constructor_WhenValidValues_ShouldCreateInstanceWithCorrectProperties(
        int maxNumberOfRows, int maxNumberOfBays, int maxNumberOfTiers)
    {
        // Act
        var dimensions = new VesselDimensions(maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers);
            
        // Assert
        Assert.NotNull(dimensions);
        Assert.Equal(maxNumberOfRows, dimensions.MaxNumberOfRows);
        Assert.Equal(maxNumberOfBays, dimensions.MaxNumberOfBays);
        Assert.Equal(maxNumberOfTiers, dimensions.MaxNumberOfTiers);
    }
        
    [Theory]
    [InlineData(0, 10, 8, "Max number of rows must be positive")]   
    [InlineData(-1, 10, 8, "Max number of rows must be positive")]
    public void Constructor_WhenInvalidRows_ShouldThrowArgumentException(
        int maxNumberOfRows, int maxNumberOfBays, int maxNumberOfTiers, string expectedMessage)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselDimensions(maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData(10, 0, 8, "Max number of bays must be positive")]  
    [InlineData(10, -1, 8, "Max number of bays must be positive")]
    public void Constructor_WhenInvalidBays_ShouldThrowArgumentException(
        int maxNumberOfRows, int maxNumberOfBays, int maxNumberOfTiers, string expectedMessage)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselDimensions(maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData(10, 10, 0, "Max number of tiers must be positive")]  
    [InlineData(10, 10, -1, "Max number of tiers must be positive")]
    public void Constructor_WhenInvalidTiers_ShouldThrowArgumentException(
        int maxNumberOfRows, int maxNumberOfBays, int maxNumberOfTiers, string expectedMessage)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselDimensions(maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }
}