using Domain.Staff;
using Xunit;

namespace Domain.Tests.Staff;

/// <summary>
/// Unit tests for StaffMemberId value object
/// </summary>
public class StaffMemberIdTests
{
    [Fact]
    public void Constructor_ValidString_CreatesStaffMemberId()
    {
        // Arrange
        var value = "SM-12345";

        // Act
        var id = new StaffMemberId(value);

        // Assert
        Assert.NotNull(id);
        Assert.Equal(value, id.AsString());
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_EmptyOrWhiteSpace_ThrowsArgumentException(string? value)
    {
        // Act & Assert
        Assert.Throws<ArgumentException>(() => new StaffMemberId(value!));
    }

    [Fact]
    public void Constructor_Null_ThrowsException()
    {
        // Act & Assert
        Assert.ThrowsAny<Exception>(() => new StaffMemberId(null!));
    }

    [Fact]
    public void AsString_ReturnsOriginalValue()
    {
        // Arrange
        var value = "SM-TEST-001";
        var id = new StaffMemberId(value);

        // Act
        var result = id.AsString();

        // Assert
        Assert.Equal(value, result);
    }

    [Fact]
    public void ImplicitConversion_FromString_CreatesStaffMemberId()
    {
        // Arrange
        var value = "SM-CONV-001";

        // Act
        StaffMemberId id = value;

        // Assert
        Assert.NotNull(id);
        Assert.Equal(value, id.AsString());
    }

    [Fact]
    public void ImplicitConversion_ToString_ReturnsString()
    {
        // Arrange
        var value = "SM-CONV-002";
        var id = new StaffMemberId(value);

        // Act
        string result = id;

        // Assert
        Assert.Equal(value, result);
    }

    [Fact]
    public void Equals_SameValue_ReturnsTrue()
    {
        // Arrange
        var value = "SM-EQUALS-001";
        var id1 = new StaffMemberId(value);
        var id2 = new StaffMemberId(value);

        // Act & Assert
        Assert.Equal(id1, id2);
    }

    [Fact]
    public void Equals_DifferentValue_ReturnsFalse()
    {
        // Arrange
        var id1 = new StaffMemberId("SM-001");
        var id2 = new StaffMemberId("SM-002");

        // Act & Assert
        Assert.NotEqual(id1, id2);
    }

    [Fact]
    public void GetHashCode_SameValue_ReturnsSameHashCode()
    {
        // Arrange
        var value = "SM-HASH-001";
        var id1 = new StaffMemberId(value);
        var id2 = new StaffMemberId(value);

        // Act & Assert
        Assert.Equal(id1.GetHashCode(), id2.GetHashCode());
    }
}
