namespace Domain.Tests.Vessel;

using Domain.Vessel;
using Xunit;

public class VesselDimensionsTests
{
    [Fact]
    public void Constructor_WithValidValues_ShouldCreateInstance()
    {
        var maxNumberOfRows = 10;
        var maxNumberOfBays = 10;
        var maxNumberOfTiers = 8;
            
        var dimensions = new VesselDimensions(maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers);
            
        Assert.NotNull(dimensions);
        Assert.Equal(maxNumberOfRows, dimensions.MaxNumberOfRows);
        Assert.Equal(maxNumberOfBays, dimensions.MaxNumberOfBays);
        Assert.Equal(maxNumberOfTiers, dimensions.MaxNumberOfTiers);
    }
        
    [Theory]
    [InlineData(0, 10, 8)]   
    [InlineData(10, 0, 8)]  
    [InlineData(10, 10, 0)]  
    public void Constructor_WithInvalidValues_ShouldThrowArgumentException(
        int maxNumberOfRows, int maxNumberOfBays, int maxNumberOfTiers)
    {
        Assert.Throws<ArgumentException>(() => new VesselDimensions(maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers));
    }
}