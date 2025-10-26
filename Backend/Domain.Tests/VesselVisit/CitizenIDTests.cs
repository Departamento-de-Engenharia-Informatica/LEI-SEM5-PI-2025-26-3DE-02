using Domain.VesselVisit;

namespace Domain.Tests.VesselVisit;

public class CitizenIDTests
{
    #region Constructor Tests

    [Fact]
    public void Constructor_WithValidCitizenID_ShouldCreateCitizenID()
    {
        // Arrange
        var validId = "PT123456";

        // Act
        var citizenId = new CitizenID(validId);

        // Assert
        Assert.Equal(validId.ToUpperInvariant(), citizenId.Value);
    }

    [Fact]
    public void Constructor_WithNullValue_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new CitizenID(null!));
        Assert.Contains("Citizen id code cannot be null or whitespace", exception.Message);
    }

    [Fact]
    public void Constructor_WithEmptyValue_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new CitizenID(""));
        Assert.Contains("Citizen id code cannot be null or whitespace", exception.Message);
    }

    [Fact]
    public void Constructor_WithWhitespaceValue_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new CitizenID("   "));
        Assert.Contains("Citizen id code cannot be null or whitespace", exception.Message);
    }

    #endregion

    #region Different Country Formats Tests

    [Fact]
    public void Constructor_WithPortugueseCitizenID_ShouldCreateCitizenID()
    {
        // Arrange
        var portugueseId = "PT123456789";

        // Act
        var citizenId = new CitizenID(portugueseId);

        // Assert
        Assert.Equal(portugueseId.ToUpperInvariant(), citizenId.Value);
    }

    [Fact]
    public void Constructor_WithSpanishCitizenID_ShouldCreateCitizenID()
    {
        // Arrange
        var spanishId = "ES12345678A";

        // Act
        var citizenId = new CitizenID(spanishId);

        // Assert
        Assert.Equal(spanishId.ToUpperInvariant(), citizenId.Value);
    }

    [Fact]
    public void Constructor_WithFrenchCitizenID_ShouldCreateCitizenID()
    {
        // Arrange
        var frenchId = "FR123456789012";

        // Act
        var citizenId = new CitizenID(frenchId);

        // Assert
        Assert.Equal(frenchId.ToUpperInvariant(), citizenId.Value);
    }

    [Fact]
    public void Constructor_WithGermanCitizenID_ShouldCreateCitizenID()
    {
        // Arrange
        var germanId = "DE123456789";

        // Act
        var citizenId = new CitizenID(germanId);

        // Assert
        Assert.Equal(germanId.ToUpperInvariant(), citizenId.Value);
    }

    [Fact]
    public void Constructor_WithNumericOnlyID_ShouldCreateCitizenID()
    {
        // Arrange
        var numericId = "123456789";

        // Act
        var citizenId = new CitizenID(numericId);

        // Assert
        Assert.Equal(numericId.ToUpperInvariant(), citizenId.Value);
    }

    #endregion

    #region Equality Tests

    [Fact]
    public void Equals_WithSameValue_ShouldReturnTrue()
    {
        // Arrange
        var id1 = new CitizenID("PT123456");
        var id2 = new CitizenID("PT123456");

        // Act & Assert
        Assert.Equal(id1, id2);
        Assert.True(id1.Equals(id2));
    }

    [Fact]
    public void Equals_WithDifferentValue_ShouldReturnFalse()
    {
        // Arrange
        var id1 = new CitizenID("PT123456");
        var id2 = new CitizenID("ES789012");

        // Act & Assert
        Assert.NotEqual(id1, id2);
        Assert.False(id1.Equals(id2));
    }

    [Fact]
    public void GetHashCode_WithSameValue_ShouldReturnSameHashCode()
    {
        // Arrange
        var id1 = new CitizenID("PT123456");
        var id2 = new CitizenID("PT123456");

        // Act & Assert
        Assert.Equal(id1.GetHashCode(), id2.GetHashCode());
    }

    [Fact]
    public void Equals_WithNull_ShouldReturnFalse()
    {
        // Arrange
        var id = new CitizenID("PT123456");

        // Act & Assert
        Assert.False(id.Equals(null));
    }

    #endregion
}
