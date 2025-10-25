using Domain.Common;
using Domain.StorageArea;
using Xunit;

namespace Domain.Tests.StorageArea;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = classe StorageArea
/// Black-box functional tests focusing on the StorageArea aggregate class behavior
/// </summary>
public class StorageAreaClassTests
{
    #region Constructor Tests

    [Fact]
    public void Constructor_WithValidParameters_CreatesStorageArea()
    {
        // Arrange
        var type = StorageAreaType.YARD;
        var location = "Zone A1";
        var maxCapacity = 1000;
        var currentOccupancy = 500;
        var servesAllDocks = true;

        // Act
        var storageArea = new Domain.StorageArea.StorageArea(
            type, location, maxCapacity, currentOccupancy, servesAllDocks);

        // Assert
        Assert.NotNull(storageArea);
        Assert.Equal(type, storageArea.Type);
        Assert.Equal(location, storageArea.Location);
        Assert.Equal(maxCapacity, storageArea.MaxCapacityTEU);
        Assert.Equal(currentOccupancy, storageArea.CurrentOccupancyTEU);
        Assert.True(storageArea.ServesAllDocks);
        Assert.Empty(storageArea.AssociatedDocks);
        Assert.Empty(storageArea.DistanceToDock);
    }

    [Fact]
    public void Constructor_WithAssociatedDocks_CreatesStorageArea()
    {
        // Arrange
        var type = StorageAreaType.WAREHOUSE;
        var location = "Building B2";
        var maxCapacity = 500;
        var currentOccupancy = 200;
        var servesAllDocks = false;
        var associatedDocks = new List<int> { 1, 3, 5 };
        var distanceToDock = new Dictionary<int, double> { { 1, 150.5 }, { 3, 200.0 } };

        // Act
        var storageArea = new Domain.StorageArea.StorageArea(
            type, location, maxCapacity, currentOccupancy, servesAllDocks, associatedDocks, distanceToDock);

        // Assert
        Assert.Equal(3, storageArea.AssociatedDocks.Count);
        Assert.Contains(1, storageArea.AssociatedDocks);
        Assert.Contains(3, storageArea.AssociatedDocks);
        Assert.Contains(5, storageArea.AssociatedDocks);
        Assert.Equal(2, storageArea.DistanceToDock.Count);
        Assert.Equal(150.5, storageArea.DistanceToDock[1]);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_WithInvalidLocation_ThrowsBadRequestException(string invalidLocation)
    {
        // Arrange
        var type = StorageAreaType.YARD;
        var maxCapacity = 1000;
        var currentOccupancy = 500;
        var servesAllDocks = true;

        // Act & Assert
        var exception = Assert.Throws<BadRequestHttpException>(() =>
            new Domain.StorageArea.StorageArea(type, invalidLocation, maxCapacity, currentOccupancy, servesAllDocks));
        Assert.Contains("Location is required", exception.Message);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(-100)]
    public void Constructor_WithInvalidMaxCapacity_ThrowsBadRequestException(int invalidCapacity)
    {
        // Arrange
        var type = StorageAreaType.YARD;
        var location = "Zone A1";
        var currentOccupancy = 0;
        var servesAllDocks = true;

        // Act & Assert
        var exception = Assert.Throws<BadRequestHttpException>(() =>
            new Domain.StorageArea.StorageArea(type, location, invalidCapacity, currentOccupancy, servesAllDocks));
        Assert.Contains("Maximum capacity must be greater than zero", exception.Message);
    }

    [Fact]
    public void Constructor_WithNegativeOccupancy_ThrowsBadRequestException()
    {
        // Arrange
        var type = StorageAreaType.YARD;
        var location = "Zone A1";
        var maxCapacity = 1000;
        var currentOccupancy = -50;
        var servesAllDocks = true;

        // Act & Assert
        var exception = Assert.Throws<BadRequestHttpException>(() =>
            new Domain.StorageArea.StorageArea(type, location, maxCapacity, currentOccupancy, servesAllDocks));
        Assert.Contains("Current occupancy cannot be negative", exception.Message);
    }

    [Fact]
    public void Constructor_WithOccupancyExceedingCapacity_ThrowsBadRequestException()
    {
        // Arrange
        var type = StorageAreaType.YARD;
        var location = "Zone A1";
        var maxCapacity = 1000;
        var currentOccupancy = 1500;
        var servesAllDocks = true;

        // Act & Assert
        var exception = Assert.Throws<BadRequestHttpException>(() =>
            new Domain.StorageArea.StorageArea(type, location, maxCapacity, currentOccupancy, servesAllDocks));
        Assert.Contains("cannot exceed maximum capacity", exception.Message);
    }

    [Fact]
    public void Constructor_WithServesAllDocksFalseAndNoDocks_ThrowsBadRequestException()
    {
        // Arrange
        var type = StorageAreaType.WAREHOUSE;
        var location = "Building B1";
        var maxCapacity = 500;
        var currentOccupancy = 100;
        var servesAllDocks = false;
        List<int>? associatedDocks = null;

        // Act & Assert
        var exception = Assert.Throws<BadRequestHttpException>(() =>
            new Domain.StorageArea.StorageArea(type, location, maxCapacity, currentOccupancy, servesAllDocks, associatedDocks));
        Assert.Contains("at least one associated dock must be provided", exception.Message);
    }

    [Fact]
    public void Constructor_WithServesAllDocksFalseAndEmptyDocks_ThrowsBadRequestException()
    {
        // Arrange
        var type = StorageAreaType.WAREHOUSE;
        var location = "Building B1";
        var maxCapacity = 500;
        var currentOccupancy = 100;
        var servesAllDocks = false;
        var associatedDocks = new List<int>();

        // Act & Assert
        var exception = Assert.Throws<BadRequestHttpException>(() =>
            new Domain.StorageArea.StorageArea(type, location, maxCapacity, currentOccupancy, servesAllDocks, associatedDocks));
        Assert.Contains("at least one associated dock must be provided", exception.Message);
    }

    #endregion

    #region Update Tests

    [Fact]
    public void Update_WithValidParameters_UpdatesStorageArea()
    {
        // Arrange
        var storageArea = CreateValidStorageArea();
        var newType = StorageAreaType.WAREHOUSE;
        var newLocation = "Zone B3";
        var newMaxCapacity = 1500;
        var newOccupancy = 750;
        var newServesAllDocks = false;
        var newAssociatedDocks = new List<int> { 2, 4 };
        var newDistances = new Dictionary<int, double> { { 2, 100.0 }, { 4, 250.5 } };

        // Act
        storageArea.Update(newType, newLocation, newMaxCapacity, newOccupancy, newServesAllDocks, newAssociatedDocks, newDistances);

        // Assert
        Assert.Equal(newType, storageArea.Type);
        Assert.Equal(newLocation, storageArea.Location);
        Assert.Equal(newMaxCapacity, storageArea.MaxCapacityTEU);
        Assert.Equal(newOccupancy, storageArea.CurrentOccupancyTEU);
        Assert.False(storageArea.ServesAllDocks);
        Assert.Equal(2, storageArea.AssociatedDocks.Count);
        Assert.Equal(2, storageArea.DistanceToDock.Count);
    }

    [Fact]
    public void Update_WithNullOptionalParameters_CreatesEmptyCollections()
    {
        // Arrange
        var storageArea = CreateValidStorageArea();

        // Act
        storageArea.Update(StorageAreaType.YARD, "Zone C1", 2000, 500, true, null, null);

        // Assert
        Assert.Empty(storageArea.AssociatedDocks);
        Assert.Empty(storageArea.DistanceToDock);
    }

    [Fact]
    public void Update_WithInvalidData_ThrowsBadRequestException()
    {
        // Arrange
        var storageArea = CreateValidStorageArea();

        // Act & Assert
        var exception = Assert.Throws<BadRequestHttpException>(() =>
            storageArea.Update(StorageAreaType.YARD, "", 1000, 500, true));
        Assert.Contains("Location is required", exception.Message);
    }

    #endregion

    #region UpdateOccupancy Tests

    [Fact]
    public void UpdateOccupancy_WithValidValue_UpdatesOccupancy()
    {
        // Arrange
        var storageArea = CreateValidStorageArea();
        var newOccupancy = 750;

        // Act
        storageArea.UpdateOccupancy(newOccupancy);

        // Assert
        Assert.Equal(newOccupancy, storageArea.CurrentOccupancyTEU);
    }

    [Fact]
    public void UpdateOccupancy_WithZero_UpdatesOccupancy()
    {
        // Arrange
        var storageArea = CreateValidStorageArea();

        // Act
        storageArea.UpdateOccupancy(0);

        // Assert
        Assert.Equal(0, storageArea.CurrentOccupancyTEU);
    }

    [Fact]
    public void UpdateOccupancy_WithMaxCapacity_UpdatesOccupancy()
    {
        // Arrange
        var storageArea = CreateValidStorageArea();
        var maxCapacity = storageArea.MaxCapacityTEU;

        // Act
        storageArea.UpdateOccupancy(maxCapacity);

        // Assert
        Assert.Equal(maxCapacity, storageArea.CurrentOccupancyTEU);
    }

    [Fact]
    public void UpdateOccupancy_WithNegativeValue_ThrowsBadRequestException()
    {
        // Arrange
        var storageArea = CreateValidStorageArea();

        // Act & Assert
        var exception = Assert.Throws<BadRequestHttpException>(() =>
            storageArea.UpdateOccupancy(-10));
        Assert.Contains("Current occupancy cannot be negative", exception.Message);
    }

    [Fact]
    public void UpdateOccupancy_ExceedingCapacity_ThrowsBadRequestException()
    {
        // Arrange
        var storageArea = CreateValidStorageArea();
        var excessiveOccupancy = storageArea.MaxCapacityTEU + 100;

        // Act & Assert
        var exception = Assert.Throws<BadRequestHttpException>(() =>
            storageArea.UpdateOccupancy(excessiveOccupancy));
        Assert.Contains("cannot exceed maximum capacity", exception.Message);
    }

    #endregion

    #region Business Rule Tests

    [Fact]
    public void Constructor_YardType_AllowsServesAllDocks()
    {
        // Arrange & Act
        var storageArea = new Domain.StorageArea.StorageArea(
            StorageAreaType.YARD, "Yard Z1", 2000, 1000, true);

        // Assert
        Assert.Equal(StorageAreaType.YARD, storageArea.Type);
        Assert.True(storageArea.ServesAllDocks);
    }

    [Fact]
    public void Constructor_WarehouseType_AllowsSpecificDocks()
    {
        // Arrange & Act
        var storageArea = new Domain.StorageArea.StorageArea(
            StorageAreaType.WAREHOUSE, "Warehouse W1", 800, 300, false,
            new List<int> { 10, 20 });

        // Assert
        Assert.Equal(StorageAreaType.WAREHOUSE, storageArea.Type);
        Assert.False(storageArea.ServesAllDocks);
        Assert.Equal(2, storageArea.AssociatedDocks.Count);
    }

    [Fact]
    public void Constructor_WithDistancesToNonAssociatedDocks_StillCreatesStorageArea()
    {
        // Arrange - Distance info for dock 99 but it's not in associated docks
        var associatedDocks = new List<int> { 1, 2 };
        var distances = new Dictionary<int, double> { { 1, 100.0 }, { 99, 500.0 } };

        // Act
        var storageArea = new Domain.StorageArea.StorageArea(
            StorageAreaType.YARD, "Zone X", 1000, 100, false, associatedDocks, distances);

        // Assert
        Assert.NotNull(storageArea);
        Assert.Equal(2, storageArea.AssociatedDocks.Count);
        Assert.Equal(2, storageArea.DistanceToDock.Count);
    }

    #endregion

    #region Edge Case Tests

    [Fact]
    public void Constructor_WithFullCapacity_CreatesStorageArea()
    {
        // Arrange & Act
        var storageArea = new Domain.StorageArea.StorageArea(
            StorageAreaType.YARD, "Full Yard", 1000, 1000, true);

        // Assert
        Assert.Equal(storageArea.MaxCapacityTEU, storageArea.CurrentOccupancyTEU);
    }

    [Fact]
    public void Constructor_WithEmptyStorage_CreatesStorageArea()
    {
        // Arrange & Act
        var storageArea = new Domain.StorageArea.StorageArea(
            StorageAreaType.WAREHOUSE, "Empty Warehouse", 500, 0, true);

        // Assert
        Assert.Equal(0, storageArea.CurrentOccupancyTEU);
    }

    [Fact]
    public void Update_ChangingFromServesAllToSpecificDocks_RequiresDockList()
    {
        // Arrange
        var storageArea = new Domain.StorageArea.StorageArea(
            StorageAreaType.YARD, "Zone A", 1000, 500, true);

        // Act & Assert
        var exception = Assert.Throws<BadRequestHttpException>(() =>
            storageArea.Update(StorageAreaType.WAREHOUSE, "Zone A", 1000, 500, false, null));
        Assert.Contains("at least one associated dock must be provided", exception.Message);
    }

    [Fact]
    public void Update_ChangingFromSpecificDocksToServesAll_ClearsDockList()
    {
        // Arrange
        var storageArea = new Domain.StorageArea.StorageArea(
            StorageAreaType.WAREHOUSE, "Warehouse", 500, 200, false, new List<int> { 1, 2 });
        Assert.Equal(2, storageArea.AssociatedDocks.Count);

        // Act
        storageArea.Update(StorageAreaType.YARD, "Warehouse", 500, 200, true, null);

        // Assert
        Assert.True(storageArea.ServesAllDocks);
        Assert.Empty(storageArea.AssociatedDocks);
    }

    #endregion

    #region Helper Methods

    private static Domain.StorageArea.StorageArea CreateValidStorageArea()
    {
        return new Domain.StorageArea.StorageArea(
            StorageAreaType.YARD,
            "Test Zone",
            1000,
            500,
            true
        );
    }

    #endregion
}
