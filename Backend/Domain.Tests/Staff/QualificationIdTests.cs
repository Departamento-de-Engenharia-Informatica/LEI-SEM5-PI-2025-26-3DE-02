using Domain.Staff;
using Xunit;

namespace Domain.Tests.Staff;

/// <summary>
/// Unit tests for QualificationId value object
/// </summary>
public class QualificationIdTests
{
    [Fact]
    public void Constructor_ValidGuid_CreatesQualificationId()
    {
        // Arrange
        var guid = Guid.NewGuid();

        // Act
        var id = new QualificationId(guid);

        // Assert
        Assert.NotNull(id);
        Assert.Equal(guid.ToString(), id.AsString());
    }

    [Fact]
    public void Constructor_ValidGuidString_CreatesQualificationId()
    {
        // Arrange
        var guid = Guid.NewGuid();
        var guidString = guid.ToString();

        // Act
        var id = new QualificationId(guidString);

        // Assert
        Assert.NotNull(id);
        Assert.Equal(guidString, id.AsString());
    }

    [Fact]
    public void Constructor_InvalidGuidString_ThrowsFormatException()
    {
        // Arrange
        var invalidGuid = "not-a-guid";

        // Act & Assert
        Assert.Throws<FormatException>(() => new QualificationId(invalidGuid));
    }

    [Fact]
    public void AsString_ReturnsGuidAsString()
    {
        // Arrange
        var guid = Guid.NewGuid();
        var id = new QualificationId(guid);

        // Act
        var result = id.AsString();

        // Assert
        Assert.Equal(guid.ToString(), result);
    }

    [Fact]
    public void Equals_SameGuid_ReturnsTrue()
    {
        // Arrange
        var guid = Guid.NewGuid();
        var id1 = new QualificationId(guid);
        var id2 = new QualificationId(guid);

        // Act & Assert
        Assert.Equal(id1, id2);
    }

    [Fact]
    public void Equals_DifferentGuid_ReturnsFalse()
    {
        // Arrange
        var id1 = new QualificationId(Guid.NewGuid());
        var id2 = new QualificationId(Guid.NewGuid());

        // Act & Assert
        Assert.NotEqual(id1, id2);
    }

    [Fact]
    public void GetHashCode_SameGuid_ReturnsSameHashCode()
    {
        // Arrange
        var guid = Guid.NewGuid();
        var id1 = new QualificationId(guid);
        var id2 = new QualificationId(guid);

        // Act & Assert
        Assert.Equal(id1.GetHashCode(), id2.GetHashCode());
    }

    [Fact]
    public void Constructor_EmptyGuid_CreatesIdWithEmptyGuid()
    {
        // Arrange
        var emptyGuid = Guid.Empty;

        // Act
        var id = new QualificationId(emptyGuid);

        // Assert
        Assert.NotNull(id);
        Assert.Equal(emptyGuid.ToString(), id.AsString());
    }
}
