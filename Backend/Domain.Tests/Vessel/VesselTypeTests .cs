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
    public void Constructor_WhenValidData_ShouldCreateVesselTypeWithCorrectProperties(string name, string description,
        int capacity)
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
    [InlineData(" ")]
    [InlineData("   ")]
    public void Constructor_WhenInvalidName_ShouldThrowArgumentException(string invalidName,
        string expectedMessage = "Name is required")
    {
        // Arrange
        const string description = "Valid description";
        const int capacity = 10;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            new VesselType(invalidName, description, capacity, DefaultDimensions, DefaultMeasurements));

        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_WhenInvalidDescription_ShouldThrowArgumentException(string invalidDescription,
        string expectedMessage = "Description is required")
    {
        // Arrange
        const string name = "Valid name";
        const int capacity = 10;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            new VesselType(name, invalidDescription, capacity, DefaultDimensions, DefaultMeasurements));

        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void Constructor_WhenNonPositiveCapacity_ShouldThrowArgumentException(int invalidCapacity,
        string expectedMessage = "Capacity must be positive")
    {
        // Arrange
        const string name = "Valid name";
        const string description = "Valid description";

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            new VesselType(name, description, invalidCapacity, DefaultDimensions, DefaultMeasurements));

        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData(101)]
    [InlineData(150)]
    [InlineData(200)]
    public void Constructor_WhenCapacityExceedsMaximum_ShouldThrowArgumentException(int invalidCapacity)
    {
        // Arrange
        const string name = "Valid name";
        const string description = "Valid description";
        const string expectedMessage = "Capacity exceeds possible container slots based on dimensions.";

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            new VesselType(name, description, invalidCapacity, DefaultDimensions, DefaultMeasurements));

        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }
    
    [Fact]
    public void Constructor_WhenNullDimensions_ShouldThrowArgumentNullException()
    {
        // Arrange
        const string name = "Valid name";
        const string description = "Valid description";
        const int capacity = 10;

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new VesselType(name, description, capacity, null!, DefaultMeasurements));
    }

    [Fact]
    public void Constructor_WhenNullMeasurements_ShouldThrowArgumentNullException()
    {
        // Arrange
        const string name = "Valid name";
        const string description = "Valid description";
        const int capacity = 10;

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new VesselType(name, description, capacity, DefaultDimensions, null!));
    }

    [Fact]
    public void Update_WhenValidData_ShouldUpdateAllProperties()
    {
        // Arrange
        var vesselType = new VesselType("Original", "Original desc", 10, DefaultDimensions, DefaultMeasurements);
        var expectedName = "Updated";
        var expectedDescription = "Updated desc";
        var expectedCapacity = 20;

        // Act
        vesselType.Update(expectedName, expectedDescription, expectedCapacity, DefaultDimensions, DefaultMeasurements);

        // Assert
        Assert.Equal(expectedName, vesselType.Name);
        Assert.Equal(expectedDescription, vesselType.Description);
        Assert.Equal(expectedCapacity, vesselType.Capacity);
    }

    [Theory]
    [InlineData("", "Valid desc", 10)]
    [InlineData("   ", "Valid desc", 10)]
    public void Update_WhenInvalidName_ShouldThrowArgumentException(
        string invalidName, string description, int capacity, string expectedMessage = "Name is required")
    {
        // Arrange
        var vesselType = new VesselType("Original", "Original desc", 10, DefaultDimensions, DefaultMeasurements);

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            vesselType.Update(invalidName, description, capacity, DefaultDimensions, DefaultMeasurements));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData("Valid name", "", 10)]
    [InlineData("Valid name", "   ", 10)]
    public void Update_WhenInvalidDescription_ShouldThrowArgumentException(
        string name, string invalidDescription, int capacity, string expectedMessage = "Description is required")
    {
        // Arrange
        var vesselType = new VesselType("Original", "Original desc", 10, DefaultDimensions, DefaultMeasurements);

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            vesselType.Update(name, invalidDescription, capacity, DefaultDimensions, DefaultMeasurements));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData(0, "Capacity must be positive")]
    [InlineData(-1, "Capacity must be positive")]
    public void Update_WhenNonPositiveCapacity_ShouldThrowArgumentException(
        int invalidCapacity, string expectedMessage)
    {
        // Arrange
        var vesselType = new VesselType("Original", "Original desc", 10, DefaultDimensions, DefaultMeasurements);

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            vesselType.Update("Valid name", "Valid desc", invalidCapacity, DefaultDimensions, DefaultMeasurements));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Theory]
    [InlineData(101)]
    [InlineData(200)]
    public void Update_WhenCapacityExceedsMaximum_ShouldThrowArgumentException(int invalidCapacity)
    {
        // Arrange
        var vesselType = new VesselType("Original", "Original desc", 10, DefaultDimensions, DefaultMeasurements);
        const string expectedMessage = "Capacity exceeds possible container slots based on dimensions.";

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            vesselType.Update("Valid name", "Valid desc", invalidCapacity, DefaultDimensions, DefaultMeasurements));
        
        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Fact]
    public void Update_WhenNullDimensions_ShouldThrowArgumentNullException()
    {
        // Arrange
        var vesselType = new VesselType("Original", "Original desc", 10, DefaultDimensions, DefaultMeasurements);

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            vesselType.Update("Valid", "Valid desc", 10, null!, DefaultMeasurements));
    }

    [Fact]
    public void Update_WhenNullMeasurements_ShouldThrowArgumentNullException()
    {
        // Arrange
        var vesselType = new VesselType("Original", "Original desc", 10, DefaultDimensions, DefaultMeasurements);

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            vesselType.Update("Valid", "Valid desc", 10, DefaultDimensions, null!));
    }
}