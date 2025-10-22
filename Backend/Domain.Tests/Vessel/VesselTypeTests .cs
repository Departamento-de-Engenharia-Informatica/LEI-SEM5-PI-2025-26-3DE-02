using Domain.Vessel;

namespace Domain.Tests.Vessel;

public class VesselTypeTests
{
    private static VesselDimensions DefaultDimensions => new(10, 5, 2); // 10*5*2 = 100
    private static VesselMeasurements DefaultMeasurements => new(100, 20, 9);
    
    [Theory]
    [InlineData("Container Ship", "A vessel for carrying containers.", 100)]
    [InlineData("Bulk Carrier", "A vessel for carrying bulk cargo.", 50)]
    [InlineData("Tanker", "A vessel for carrying liquids.", 30)]
    public void Should_Create_VesselType_With_Valid_Data(string name, string description, int capacity)
    {
        var vesselType = new VesselType(name, description, capacity, DefaultDimensions, DefaultMeasurements);
        
        Assert.Equal(name, vesselType.Name);
        Assert.Equal(description, vesselType.Description);
        Assert.Equal(capacity, vesselType.Capacity);
        Assert.Equal(DefaultDimensions.MaxNumberOfRows, vesselType.Dimensions.MaxNumberOfRows);
        Assert.Equal(DefaultDimensions.MaxNumberOfBays, vesselType.Dimensions.MaxNumberOfBays);
        Assert.Equal(DefaultDimensions.MaxNumberOfTiers, vesselType.Dimensions.MaxNumberOfTiers);
        Assert.Equal(DefaultMeasurements.Length, vesselType.Measurements.Length);
        Assert.Equal(DefaultMeasurements.Beam, vesselType.Measurements.Beam);
        Assert.Equal(DefaultMeasurements.Draft, vesselType.Measurements.Draft);
    }
    
    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Should_Throw_When_Name_Is_Invalid(string invalidName)
    {
        const string description = "Valid description";
        const int capacity = 10;
        
        Assert.Throws<ArgumentException>(() =>
            new VesselType(invalidName, description, capacity, DefaultDimensions, DefaultMeasurements));
    }
    
    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Should_Throw_When_Description_Is_Invalid(string invalidDescription)
    {
        const string name = "Valid name";
        const int capacity = 10;
        
        Assert.Throws<ArgumentException>(() =>
            new VesselType(name, invalidDescription, capacity, DefaultDimensions, DefaultMeasurements));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void Should_Throw_When_Capacity_Is_NonPositive(int invalidCapacity)
    {
        const string name = "Valid name";
        const string description = "Valid description";
        
        Assert.Throws<ArgumentException>(() =>
            new VesselType(name, description, invalidCapacity, DefaultDimensions, DefaultMeasurements));
    }

    [Fact]
    public void Should_Throw_When_Capacity_Exceeds_MaxPossible()
    {
        const string name = "Valid name";
        const string description = "Valid description";
        const int invalidCapacity = 200; // Exceeds 10*5*2 = 100 that is max possible
        
        Assert.Throws<ArgumentException>(() =>
            new VesselType(name, description, invalidCapacity, DefaultDimensions, DefaultMeasurements));
    }
    
    [Fact]
    public void Should_Update_VesselType_With_Valid_Data()
    {
        var vesselType = new VesselType("A", "B", 10, DefaultDimensions, DefaultMeasurements);
        
        vesselType.Update("Updated", "Updated desc", 20, DefaultDimensions, DefaultMeasurements);
        
        Assert.Equal("Updated", vesselType.Name);
        Assert.Equal("Updated desc", vesselType.Description);
        Assert.Equal(20, vesselType.Capacity);
    }

    [Fact]
    public void Should_Throw_On_Update_When_Data_Is_Invalid()
    {
        var vesselType = new VesselType("A", "B", 10, DefaultDimensions, DefaultMeasurements);
        
        Assert.Throws<ArgumentException>(() =>
            vesselType.Update("", "Valid desc", 10, DefaultDimensions, DefaultMeasurements));
        
        Assert.Throws<ArgumentException>(() =>
            vesselType.Update("Valid name", "", 10, DefaultDimensions, DefaultMeasurements));
        
        Assert.Throws<ArgumentException>(() =>
            vesselType.Update("Valid name", "Valid desc", 0, DefaultDimensions, DefaultMeasurements));
        
        Assert.Throws<ArgumentException>(() =>
            vesselType.Update("Valid name", "Valid desc", 200, DefaultDimensions, DefaultMeasurements));
    }
    
    [Fact]
    public void Should_Throw_When_Update_With_Null_Dimensions()
    {
        var vesselType = new VesselType("Valid", "Desc", 10, DefaultDimensions, DefaultMeasurements);
        
        Assert.Throws<ArgumentNullException>(() =>
            vesselType.Update("Valid", "Desc", 10, null!, DefaultMeasurements));
    }
    
    [Fact]
    public void Should_Throw_When_Update_With_Null_Measurements()
    {
        var vesselType = new VesselType("Valid", "Desc", 10, DefaultDimensions, DefaultMeasurements);
        
        Assert.Throws<ArgumentNullException>(() =>
            vesselType.Update("Valid", "Desc", 10, DefaultDimensions, null!));
    }
}