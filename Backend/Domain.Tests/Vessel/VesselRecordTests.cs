namespace Domain.Tests.Vessel;

using Domain.Vessel;

public class VesselRecordTests
{
    private static Imo DefaultImo => new(123456);
    private static VesselTypeId DefaultTypeId => new (1);
    private static VesselMeasurements DefaultMeasurements => new(100, 20, 9);

    [Theory]
    [InlineData(123456, "Container Ship Alpha", "Owner A", "Operator A")]
    [InlineData(234567, "Bulk Carrier Beta", "Owner B", "Operator B")]
    [InlineData(345678, "Tanker Gamma", "Owner C", "Operator C")]
    public void Constructor_WhenValidData_ShouldCreateVesselRecordWithCorrectProperties(
        int imoNumber, string name, string owner, string operatorName)
    {
        // Arrange
        var imo = new Imo(imoNumber);
        var typeId = DefaultTypeId;

        // Act
        var vesselRecord = new VesselRecord(imo, name, typeId, owner, operatorName, DefaultMeasurements);

        // Assert
        Assert.Equal(imo, vesselRecord.Id);
        Assert.Equal(name, vesselRecord.Name);
        Assert.Equal(typeId, vesselRecord.VesselTypeId);
        Assert.Equal(owner, vesselRecord.VesselOwner);
        Assert.Equal(operatorName, vesselRecord.VesselOperator);
        Assert.Equal(DefaultMeasurements.Length, vesselRecord.Measurements.Length);
        Assert.Equal(DefaultMeasurements.Beam, vesselRecord.Measurements.Beam);
        Assert.Equal(DefaultMeasurements.Draft, vesselRecord.Measurements.Draft);
    }

    [Theory]
    [InlineData("", "Name is required")]
    [InlineData("   ", "Name is required")]
    [InlineData(null, "Name is required")]
    public void Constructor_WhenInvalidName_ShouldThrowArgumentException(
        string invalidName, string expectedMessage)
    {
        // Arrange
        var imo = DefaultImo;
        var typeId = DefaultTypeId;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            new VesselRecord(imo, invalidName, typeId, "Owner", "Operator", DefaultMeasurements));

        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Fact]
    public void Constructor_WhenNullMeasurements_ShouldThrowArgumentNullException()
    {
        // Arrange
        var imo = DefaultImo;
        var typeId = DefaultTypeId;

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new VesselRecord(imo, "Valid Name", typeId, "Owner", "Operator", null!));
    }

    [Fact]
    public void Update_WhenValidData_ShouldUpdateAllProperties()
    {
        // Arrange
        var vesselRecord = new VesselRecord(DefaultImo, "Original", DefaultTypeId, "Owner A", "Operator A", DefaultMeasurements);
        var newTypeId = new VesselTypeId(2);
        var newMeasurements = new VesselMeasurements(150, 25, 10);

        // Act
        vesselRecord.Update("Updated Name", newTypeId, "Owner B", "Operator B", newMeasurements);

        // Assert
        Assert.Equal("Updated Name", vesselRecord.Name);
        Assert.Equal(newTypeId, vesselRecord.VesselTypeId);
        Assert.Equal("Owner B", vesselRecord.VesselOwner);
        Assert.Equal("Operator B", vesselRecord.VesselOperator);
        Assert.Equal(newMeasurements, vesselRecord.Measurements);
    }

    [Theory]
    [InlineData("", "Name is required")]
    [InlineData("   ", "Name is required")]
    [InlineData(null, "Name is required")]
    public void Update_WhenInvalidName_ShouldThrowArgumentException(
        string invalidName, string expectedMessage)
    {
        // Arrange
        var vesselRecord = new VesselRecord(DefaultImo, "Original", DefaultTypeId, "Owner", "Operator", DefaultMeasurements);

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            vesselRecord.Update(invalidName, DefaultTypeId, "Owner", "Operator", DefaultMeasurements));

        Assert.Contains(expectedMessage.ToLower(), exception.Message.ToLower());
    }

    [Fact]
    public void Update_WhenNullMeasurements_ShouldThrowArgumentNullException()
    {
        // Arrange
        var vesselRecord = new VesselRecord(DefaultImo, "Original", DefaultTypeId, "Owner", "Operator", DefaultMeasurements);

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            vesselRecord.Update("Valid", DefaultTypeId, "Owner", "Operator", null!));
    }
    
}
