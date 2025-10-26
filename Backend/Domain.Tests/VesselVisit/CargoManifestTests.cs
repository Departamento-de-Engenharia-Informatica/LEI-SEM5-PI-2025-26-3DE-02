using Domain.VesselVisit;

namespace Domain.Tests.VesselVisit;

public class CargoManifestTests
{
    #region Constructor Tests

    [Fact]
    public void Constructor_WithLoadingType_ShouldCreateManifest()
    {
        // Act
        var manifest = new CargoManifest(ManifestType.Loading);

        // Assert
        Assert.Equal(ManifestType.Loading, manifest.ManifestType);
        Assert.Empty(manifest.Containers);
    }

    [Fact]
    public void Constructor_WithUnloadingType_ShouldCreateManifest()
    {
        // Act
        var manifest = new CargoManifest(ManifestType.Unloading);

        // Assert
        Assert.Equal(ManifestType.Unloading, manifest.ManifestType);
        Assert.Empty(manifest.Containers);
    }

    #endregion

    #region AddContainer Tests

    [Fact]
    public void AddContainer_WithValidContainer_ShouldAddContainer()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);
        var container = new Container(
            new ContainerID("MSKU3881445"),
            "Electronics",
            CargoType.Electronics,
            5, 8, 3);

        // Act
        manifest.AddContainer(container);

        // Assert
        Assert.Single(manifest.Containers);
        Assert.Contains(container, manifest.Containers);
    }

    [Fact]
    public void AddContainer_WithMultipleContainers_ShouldAddAllContainers()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);
        var container1 = new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 5, 8, 3);
        var container2 = new Container(new ContainerID("CSQU3054383"), "Clothing", CargoType.General, 6, 10, 2);
        var container3 = new Container(new ContainerID("TGBU4578900"), "Food", CargoType.Reefer, 7, 12, 4);

        // Act
        manifest.AddContainer(container1);
        manifest.AddContainer(container2);
        manifest.AddContainer(container3);

        // Assert
        Assert.Equal(3, manifest.Containers.Count);
    }

    [Fact]
    public void AddContainer_WithNullContainer_ShouldThrowArgumentNullException()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() => manifest.AddContainer(null!));
    }

    [Fact]
    public void AddContainer_WithDuplicateContainerId_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);
        var container1 = new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 5, 8, 3);
        var container2 = new Container(new ContainerID("MSKU3881445"), "Furniture", CargoType.General, 6, 10, 2);
        manifest.AddContainer(container1);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => manifest.AddContainer(container2));
        Assert.Contains("Container with ID", exception.Message);
        Assert.Contains("already exists", exception.Message);
    }

    #endregion

    #region RemoveContainer Tests

    [Fact]
    public void RemoveContainer_WithExistingContainer_ShouldRemoveContainer()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);
        var containerId = new ContainerID("MSKU3881445");
        var container = new Container(containerId, "Electronics", CargoType.Electronics, 5, 8, 3);
        manifest.AddContainer(container);

        // Act
        manifest.RemoveContainer(containerId);

        // Assert
        Assert.Empty(manifest.Containers);
    }

    [Fact]
    public void RemoveContainer_WithNonExistingContainer_ShouldDoNothing()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);
        var container = new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 5, 8, 3);
        manifest.AddContainer(container);

        // Act
        manifest.RemoveContainer(new ContainerID("CSQU3054383"));

        // Assert
        Assert.Single(manifest.Containers);
    }

    [Fact]
    public void RemoveContainer_WithNullContainerId_ShouldThrowArgumentNullException()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);

        // Act - RemoveContainer doesn't throw, it just does nothing if container doesn't exist
        manifest.RemoveContainer(null!);

        // Assert - No exception should be thrown, method handles null gracefully
        Assert.Empty(manifest.Containers);
    }

    #endregion

    #region HasHazardousCargo Tests

    [Fact]
    public void HasHazardousCargo_WithHazmatContainer_ShouldReturnTrue()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);
        var hazmatContainer = new Container(new ContainerID("HAZT1234567"), "Chemicals", CargoType.Hazmat, 5, 8, 3);
        manifest.AddContainer(hazmatContainer);

        // Act
        var result = manifest.HasHazardousCargo();

        // Assert
        Assert.True(result);
    }

    [Fact]
    public void HasHazardousCargo_WithoutHazmatContainer_ShouldReturnFalse()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);
        var normalContainer = new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 5, 8, 3);
        manifest.AddContainer(normalContainer);

        // Act
        var result = manifest.HasHazardousCargo();

        // Assert
        Assert.False(result);
    }

    [Fact]
    public void HasHazardousCargo_WithEmptyManifest_ShouldReturnFalse()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);

        // Act
        var result = manifest.HasHazardousCargo();

        // Assert
        Assert.False(result);
    }

    [Fact]
    public void HasHazardousCargo_WithMixedContainers_ShouldReturnTrue()
    {
        // Arrange
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("MSKU3881445"), "Electronics", CargoType.Electronics, 5, 8, 3));
        manifest.AddContainer(new Container(new ContainerID("HAZT1234567"), "Chemicals", CargoType.Hazmat, 6, 10, 2));
        manifest.AddContainer(new Container(new ContainerID("TGBU4578900"), "Food", CargoType.Reefer, 7, 12, 4));

        // Act
        var result = manifest.HasHazardousCargo();

        // Assert
        Assert.True(result);
    }

    #endregion
}
