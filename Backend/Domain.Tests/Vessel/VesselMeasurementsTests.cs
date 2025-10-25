namespace Domain.Tests.Vessel;

using Domain.Vessel;
using Xunit;

public class VesselMeasurementsTests
{
        [Fact]
        public void Constructor_WithValidValues_ShouldCreateInstance()
        {
            var length = 100.0;
            var beam = 20.0;
            var draft = 8.0;
            
            var measurements = new VesselMeasurements(length, beam, draft);
            
            Assert.NotNull(measurements);
            Assert.Equal(length, measurements.Length);
            Assert.Equal(beam, measurements.Beam);
            Assert.Equal(draft, measurements.Draft);
        }
        
        [Theory]
        [InlineData(0, 20, 8)]   
        [InlineData(100, 0, 8)]  
        [InlineData(100, 20, 0)]  
        [InlineData(100, 100, 8)] 
        [InlineData(100, 101, 8)] 
        [InlineData(100, 20, 10)] 
        public void Constructor_WithInvalidValues_ShouldThrowArgumentException(double length, double beam, double draft)
        {
            Assert.Throws<ArgumentException>(() => new VesselMeasurements(length, beam, draft));
        }
}