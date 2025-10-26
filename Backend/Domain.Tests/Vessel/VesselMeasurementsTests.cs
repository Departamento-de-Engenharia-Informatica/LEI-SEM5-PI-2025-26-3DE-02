namespace Domain.Tests.Vessel;

using Domain.Vessel;
using Xunit;

public class VesselMeasurementsTests
{
    [Theory]
    [InlineData(100.0, 20.0, 8.0)]
    [InlineData(50.5, 10.5, 5.0)]
    [InlineData(200.0, 50.0, 15.0)]
    public void Constructor_WhenValidValues_ShouldCreateInstanceWithCorrectProperties(
        double length, double beam, double draft)
    {
        // Act
        var measurements = new VesselMeasurements(length, beam, draft);
        
        // Assert
        Assert.NotNull(measurements);
        Assert.Equal(length, measurements.Length);
        Assert.Equal(beam, measurements.Beam);
        Assert.Equal(draft, measurements.Draft);
    }
    
    [Theory]
    [InlineData(0, 20, 8)]   
    [InlineData(-10, 20, 8)]
    public void Constructor_WhenInvalidLength_ShouldThrowArgumentException(
        double length, double beam, double draft, string expectedMessage = "Length must be positive")
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselMeasurements(length, beam, draft));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData(100, 0, 8)]  
    [InlineData(100, -5, 8)]
    public void Constructor_WhenInvalidBeam_ShouldThrowArgumentException(
        double length, double beam, double draft, string expectedMessage = "Beam must be positive")
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselMeasurements(length, beam, draft));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData(100, 20, 0)]  
    [InlineData(100, 20, -2)]
    public void Constructor_WhenInvalidDraft_ShouldThrowArgumentException(
        double length, double beam, double draft, string expectedMessage = "Draft must be positive")
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselMeasurements(length, beam, draft));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData(100, 100, 8)]
    [InlineData(100, 101, 8)]
    public void Constructor_WhenBeamExceedsLength_ShouldThrowArgumentException(
        double length, double beam, double draft, string expectedMessage = "Beam cannot be greater than length.")
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselMeasurements(length, beam, draft));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData(100, 20, 10)]
    [InlineData(100, 20, 25)]
    public void Constructor_WhenDraftExceedsBeam_ShouldThrowArgumentException(
        double length, double beam, double draft, string expectedMessage = "Draft is unrealistically large compared to beam.")
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselMeasurements(length, beam, draft));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }
}
