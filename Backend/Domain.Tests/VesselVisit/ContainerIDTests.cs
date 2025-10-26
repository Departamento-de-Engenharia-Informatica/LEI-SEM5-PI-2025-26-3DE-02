using Domain.VesselVisit;

namespace Domain.Tests.VesselVisit;

public class ContainerIDTests
{
    #region Constructor Tests

    [Fact]
    public void Constructor_WithValidContainerID_ShouldCreateContainerID()
    {
        // Arrange
        var validId = "MSKU3881445";

        // Act
        var containerId = new ContainerID(validId);

        // Assert
        Assert.Equal(validId.ToUpperInvariant(), containerId.Value);
    }

    [Fact]
    public void Constructor_WithNullValue_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new ContainerID(null!));
        Assert.Contains("Container ID", exception.Message);
    }

    [Fact]
    public void Constructor_WithEmptyValue_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new ContainerID(""));
        Assert.Contains("Container ID", exception.Message);
    }

    [Fact]
    public void Constructor_WithWhitespaceValue_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new ContainerID("   "));
        Assert.Contains("Container ID", exception.Message);
    }

    #endregion

    #region ISO 6346 Format Tests

    [Fact]
    public void Constructor_WithValidISO6346Format_ShouldCreateContainerID()
    {
        // Arrange
        var validIds = new[]
        {
            "MSKU3881445",
            "CSQU3054383",
            "TGBU4578900",
            "HAZT1234567"
        };

        // Act & Assert
        foreach (var id in validIds)
        {
            var containerId = new ContainerID(id);
            Assert.Equal(id.ToUpperInvariant(), containerId.Value);
        }
    }

    [Fact]
    public void Constructor_WithMixedCaseISO6346_ShouldCreateContainerID()
    {
        // Arrange
        var mixedCaseId = "MsKu3881445";

        // Act
        var containerId = new ContainerID(mixedCaseId);

        // Assert
        Assert.Equal(mixedCaseId.ToUpperInvariant(), containerId.Value);
    }

    #endregion

    #region Equality Tests

    [Fact]
    public void Equals_WithSameValue_ShouldReturnTrue()
    {
        // Arrange
        var id1 = new ContainerID("MSKU3881445");
        var id2 = new ContainerID("MSKU3881445");

        // Act & Assert
        Assert.Equal(id1, id2);
        Assert.True(id1.Equals(id2));
    }

    [Fact]
    public void Equals_WithDifferentValue_ShouldReturnFalse()
    {
        // Arrange
        var id1 = new ContainerID("MSKU3881445");
        var id2 = new ContainerID("CSQU3054383");

        // Act & Assert
        Assert.NotEqual(id1, id2);
        Assert.False(id1.Equals(id2));
    }

    [Fact]
    public void GetHashCode_WithSameValue_ShouldReturnSameHashCode()
    {
        // Arrange
        var id1 = new ContainerID("MSKU3881445");
        var id2 = new ContainerID("MSKU3881445");

        // Act & Assert
        Assert.Equal(id1.GetHashCode(), id2.GetHashCode());
    }

    #endregion
}
