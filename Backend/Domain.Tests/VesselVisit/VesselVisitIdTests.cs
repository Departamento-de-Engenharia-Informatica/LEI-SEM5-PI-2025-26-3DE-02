using Domain.VesselVisit;

namespace Domain.Tests.VesselVisit;

public class VesselVisitIdTests
{
    #region Constructor Tests

    [Fact]
    public void Constructor_WithValidId_ShouldCreateVesselVisitId()
    {
        // Arrange
        var id = 1;

        // Act
        var vesselVisitId = new VesselVisitId(id);

        // Assert
        Assert.Equal(id, vesselVisitId.AsInt());
    }

    [Fact]
    public void Constructor_WithZero_ShouldCreateVesselVisitId()
    {
        // Arrange
        var id = 0;

        // Act
        var vesselVisitId = new VesselVisitId(id);

        // Assert
        Assert.Equal(id, vesselVisitId.AsInt());
    }

    [Fact]
    public void Constructor_WithLargeId_ShouldCreateVesselVisitId()
    {
        // Arrange
        var id = 999999;

        // Act
        var vesselVisitId = new VesselVisitId(id);

        // Assert
        Assert.Equal(id, vesselVisitId.AsInt());
    }

    #endregion

    #region Equality Tests

    [Fact]
    public void Equals_WithSameValue_ShouldReturnTrue()
    {
        // Arrange
        var id1 = new VesselVisitId(1);
        var id2 = new VesselVisitId(1);

        // Act & Assert
        Assert.Equal(id1, id2);
        Assert.True(id1.Equals(id2));
    }

    [Fact]
    public void Equals_WithDifferentValue_ShouldReturnFalse()
    {
        // Arrange
        var id1 = new VesselVisitId(1);
        var id2 = new VesselVisitId(2);

        // Act & Assert
        Assert.NotEqual(id1, id2);
        Assert.False(id1.Equals(id2));
    }

    [Fact]
    public void GetHashCode_WithSameValue_ShouldReturnSameHashCode()
    {
        // Arrange
        var id1 = new VesselVisitId(1);
        var id2 = new VesselVisitId(1);

        // Act & Assert
        Assert.Equal(id1.GetHashCode(), id2.GetHashCode());
    }

    [Fact]
    public void Equals_WithNull_ShouldReturnFalse()
    {
        // Arrange
        var id = new VesselVisitId(1);

        // Act & Assert
        Assert.False(id.Equals(null));
    }

    #endregion

    #region AsInt Tests

    [Fact]
    public void AsInt_ShouldReturnCorrectValue()
    {
        // Arrange
        var values = new[] { 1, 5, 100, 1000, 999999 };

        foreach (var value in values)
        {
            // Act
            var vesselVisitId = new VesselVisitId(value);

            // Assert
            Assert.Equal(value, vesselVisitId.AsInt());
        }
    }

    #endregion
}

