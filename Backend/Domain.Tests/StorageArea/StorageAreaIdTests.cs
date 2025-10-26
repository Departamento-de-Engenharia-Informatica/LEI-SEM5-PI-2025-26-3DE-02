using Domain.StorageArea;
using Xunit;

namespace Domain.Tests.StorageArea;

/// <summary>
/// Unit tests for StorageAreaId value object
/// </summary>
public class StorageAreaIdTests
{
    [Fact]
    public void Constructor_ValidGuid_CreatesStorageAreaId()
    {
        // Arrange
        var guid = Guid.NewGuid();

        // Act
        var id = new StorageAreaId(guid);

        // Assert
        Assert.NotNull(id);
        Assert.Equal(guid, id.AsGuid());
        Assert.Equal(guid.ToString(), id.AsString());
    }

    [Fact]
    public void Constructor_ValidGuidString_CreatesStorageAreaId()
    {
        // Arrange
        var guid = Guid.NewGuid();
        var guidString = guid.ToString();

        // Act
        var id = new StorageAreaId(guidString);

        // Assert
        Assert.NotNull(id);
        Assert.Equal(guid, id.AsGuid());
        Assert.Equal(guidString, id.AsString());
    }

    [Fact]
    public void Constructor_InvalidGuidString_ThrowsFormatException()
    {
        // Arrange
        var invalidGuid = "not-a-valid-guid";

        // Act & Assert
        Assert.Throws<FormatException>(() => new StorageAreaId(invalidGuid));
    }

    [Fact]
    public void AsString_ReturnsGuidAsString()
    {
        // Arrange
        var guid = Guid.NewGuid();
        var id = new StorageAreaId(guid);

        // Act
        var result = id.AsString();

        // Assert
        Assert.Equal(guid.ToString(), result);
    }

    [Fact]
    public void AsGuid_ReturnsInternalGuid()
    {
        // Arrange
        var guid = Guid.NewGuid();
        var id = new StorageAreaId(guid);

        // Act
        var result = id.AsGuid();

        // Assert
        Assert.Equal(guid, result);
    }

    [Fact]
    public void NewId_GeneratesNewUniqueId()
    {
        // Act
        var id1 = StorageAreaId.NewId();
        var id2 = StorageAreaId.NewId();

        // Assert
        Assert.NotNull(id1);
        Assert.NotNull(id2);
        Assert.NotEqual(id1, id2);
        Assert.NotEqual(Guid.Empty, id1.AsGuid());
        Assert.NotEqual(Guid.Empty, id2.AsGuid());
    }

    [Fact]
    public void Equals_SameGuid_ReturnsTrue()
    {
        // Arrange
        var guid = Guid.NewGuid();
        var id1 = new StorageAreaId(guid);
        var id2 = new StorageAreaId(guid);

        // Act & Assert
        Assert.Equal(id1, id2);
    }

    [Fact]
    public void Equals_DifferentGuid_ReturnsFalse()
    {
        // Arrange
        var id1 = new StorageAreaId(Guid.NewGuid());
        var id2 = new StorageAreaId(Guid.NewGuid());

        // Act & Assert
        Assert.NotEqual(id1, id2);
    }

    [Fact]
    public void GetHashCode_SameGuid_ReturnsSameHashCode()
    {
        // Arrange
        var guid = Guid.NewGuid();
        var id1 = new StorageAreaId(guid);
        var id2 = new StorageAreaId(guid);

        // Act & Assert
        Assert.Equal(id1.GetHashCode(), id2.GetHashCode());
    }

    [Fact]
    public void Constructor_EmptyGuid_CreatesIdWithEmptyGuid()
    {
        // Arrange
        var emptyGuid = Guid.Empty;

        // Act
        var id = new StorageAreaId(emptyGuid);

        // Assert
        Assert.NotNull(id);
        Assert.Equal(emptyGuid, id.AsGuid());
    }
}
