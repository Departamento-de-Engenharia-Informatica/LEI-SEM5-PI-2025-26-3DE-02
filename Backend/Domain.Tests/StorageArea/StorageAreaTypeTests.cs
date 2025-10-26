using Domain.StorageArea;
using Xunit;

namespace Domain.Tests.StorageArea;

/// <summary>
/// Unit tests for StorageAreaType enum
/// </summary>
public class StorageAreaTypeTests
{
    [Fact]
    public void StorageAreaType_HasYardValue()
    {
        // Act
        var yardType = StorageAreaType.YARD;

        // Assert
        Assert.Equal(StorageAreaType.YARD, yardType);
        Assert.Equal("YARD", yardType.ToString());
    }

    [Fact]
    public void StorageAreaType_HasWarehouseValue()
    {
        // Act
        var warehouseType = StorageAreaType.WAREHOUSE;

        // Assert
        Assert.Equal(StorageAreaType.WAREHOUSE, warehouseType);
        Assert.Equal("WAREHOUSE", warehouseType.ToString());
    }

    [Fact]
    public void StorageAreaType_AllValues_AreDefined()
    {
        // Act
        var allValues = Enum.GetValues<StorageAreaType>();

        // Assert
        Assert.Contains(StorageAreaType.YARD, allValues);
        Assert.Contains(StorageAreaType.WAREHOUSE, allValues);
        Assert.Equal(2, allValues.Length);
    }

    [Theory]
    [InlineData("YARD", StorageAreaType.YARD)]
    [InlineData("WAREHOUSE", StorageAreaType.WAREHOUSE)]
    public void Parse_ValidString_ReturnsCorrectEnum(string input, StorageAreaType expected)
    {
        // Act
        var result = Enum.Parse<StorageAreaType>(input);

        // Assert
        Assert.Equal(expected, result);
    }

    [Fact]
    public void Parse_InvalidString_ThrowsArgumentException()
    {
        // Arrange
        var invalidValue = "INVALID_TYPE";

        // Act & Assert
        Assert.Throws<ArgumentException>(() => Enum.Parse<StorageAreaType>(invalidValue));
    }

    [Theory]
    [InlineData(StorageAreaType.YARD, true)]
    [InlineData(StorageAreaType.WAREHOUSE, true)]
    public void IsDefined_ValidValue_ReturnsTrue(StorageAreaType type, bool expected)
    {
        // Act
        var result = Enum.IsDefined(typeof(StorageAreaType), type);

        // Assert
        Assert.Equal(expected, result);
    }

    [Fact]
    public void Equals_SameValue_ReturnsTrue()
    {
        // Arrange
        var type1 = StorageAreaType.YARD;
        var type2 = StorageAreaType.YARD;

        // Act & Assert
        Assert.Equal(type1, type2);
    }

    [Fact]
    public void Equals_DifferentValue_ReturnsFalse()
    {
        // Arrange
        var type1 = StorageAreaType.YARD;
        var type2 = StorageAreaType.WAREHOUSE;

        // Act & Assert
        Assert.NotEqual(type1, type2);
    }
}
