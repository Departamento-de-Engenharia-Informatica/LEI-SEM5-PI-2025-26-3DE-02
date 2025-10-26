using Domain.VesselVisit;

namespace Domain.Tests.VesselVisit;

public class ContainerTests
{
    #region Constructor Tests

    [Fact]
    public void Constructor_WithValidData_ShouldCreateContainer()
    {
        // Arrange
        var containerId = new ContainerID("MSKU3881445");
        var cargoDescription = "Electronics";
        var cargoType = CargoType.Electronics;
        int bay = 5, row = 8, tier = 3;

        // Act
        var container = new Container(containerId, cargoDescription, cargoType, bay, row, tier);

        // Assert
        Assert.Equal(containerId, container.ContainerID);
        Assert.Equal(cargoDescription, container.CargoDescription);
        Assert.Equal(cargoType, container.CargoType);
        Assert.Equal(bay, container.Bay);
        Assert.Equal(row, container.Row);
        Assert.Equal(tier, container.Tier);
    }

    [Fact]
    public void Constructor_WithNullContainerId_ShouldThrowArgumentNullException()
    {
        // Act & Assert
        Assert.Throws<ArgumentNullException>(() => 
            new Container(null!, "Electronics", CargoType.Electronics, 5, 8, 3));
    }

    [Fact]
    public void Constructor_WithNullCargoDescription_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Container(new ContainerID("MSKU3881445"), null!, CargoType.Electronics, 5, 8, 3));
        Assert.Contains("Cargo description", exception.Message);
    }

    [Fact]
    public void Constructor_WithEmptyCargoDescription_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Container(new ContainerID("MSKU3881445"), "", CargoType.Electronics, 5, 8, 3));
        Assert.Contains("Cargo description", exception.Message);
    }

    [Fact]
    public void Constructor_WithNegativeBay_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, -1, 8, 3));
        Assert.Contains("Bay", exception.Message);
    }

    [Fact]
    public void Constructor_WithNegativeRow_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 5, -1, 3));
        Assert.Contains("Row", exception.Message);
    }

    [Fact]
    public void Constructor_WithNegativeTier_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 5, 8, -1));
        Assert.Contains("Tier", exception.Message);
    }

    [Fact]
    public void Constructor_WithZeroBay_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 0, 8, 3));
        Assert.Contains("Bay", exception.Message);
    }

    [Fact]
    public void Constructor_WithZeroRow_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 5, 0, 3));
        Assert.Contains("Row", exception.Message);
    }

    [Fact]
    public void Constructor_WithZeroTier_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 5, 8, 0));
        Assert.Contains("Tier", exception.Message);
    }

    #endregion

    #region Different Cargo Types Tests

    [Fact]
    public void Constructor_WithGeneralCargoType_ShouldCreateContainer()
    {
        // Act
        var container = new Container(new ContainerID("MSKU3881445"), "Furniture", CargoType.General, 5, 8, 3);

        // Assert
        Assert.Equal(CargoType.General, container.CargoType);
    }

    [Fact]
    public void Constructor_WithReeferCargoType_ShouldCreateContainer()
    {
        // Act
        var container = new Container(new ContainerID("TGBU4578900"), "Frozen Food", CargoType.Reefer, 5, 8, 3);

        // Assert
        Assert.Equal(CargoType.Reefer, container.CargoType);
    }

    [Fact]
    public void Constructor_WithHazmatCargoType_ShouldCreateContainer()
    {
        // Act
        var container = new Container(new ContainerID("HAZT1234567"), "Chemicals", CargoType.Hazmat, 5, 8, 3);

        // Assert
        Assert.Equal(CargoType.Hazmat, container.CargoType);
    }

    [Fact]
    public void Constructor_WithElectronicsCargoType_ShouldCreateContainer()
    {
        // Act
        var container = new Container(new ContainerID("MSKU3881445"), "Laptops", CargoType.Electronics, 5, 8, 3);

        // Assert
        Assert.Equal(CargoType.Electronics, container.CargoType);
    }

    #endregion

    #region Position Validation Tests

    [Fact]
    public void Constructor_WithValidPositionCoordinates_ShouldCreateContainer()
    {
        // Act
        var container = new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 99, 99, 99);

        // Assert
        Assert.Equal(99, container.Bay);
        Assert.Equal(99, container.Row);
        Assert.Equal(99, container.Tier);
    }

    [Fact]
    public void Constructor_WithMaxPositionValues_ShouldCreateContainer()
    {
        // Act
        var container = new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 100, 100, 10);

        // Assert
        Assert.Equal(100, container.Bay);
        Assert.Equal(100, container.Row);
        Assert.Equal(10, container.Tier);
    }

    #endregion
}
