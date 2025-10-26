using Domain.Resource;

namespace Domain.Tests.Resource;

public class ResourceCodeTests
{
    [Theory]
    [InlineData("ABC123")]
    [InlineData("CRANE01")]
    [InlineData("truck99")]
    [InlineData("R1")]
    public void Constructor_WhenValidCode_ShouldCreateInstanceWithUppercaseValue(string code)
    {
        // Act
        var resourceCode = new ResourceCode(code);

        // Assert
        Assert.NotNull(resourceCode);
        Assert.Equal(code.ToUpperInvariant(), resourceCode.Value);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("\t")]
    public void Constructor_WhenCodeIsEmptyOrWhitespace_ShouldThrowArgumentException(string invalidCode)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new ResourceCode(invalidCode));
        Assert.Contains("cannot be null or whitespace", exception.Message);
    }

    [Theory]
    [InlineData("CRANE-01")]
    [InlineData("TRUCK_99")]
    [InlineData("R@1")]
    [InlineData("ABC 123")]
    [InlineData("CRANE.01")]
    public void Constructor_WhenCodeIsNotAlphanumeric_ShouldThrowArgumentException(string invalidCode)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new ResourceCode(invalidCode));
        Assert.Contains("alpha numeric", exception.Message);
    }

    [Fact]
    public void Constructor_WhenCodeExceeds50Characters_ShouldThrowArgumentException()
    {
        // Arrange
        var longCode = new string('A', 51);

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new ResourceCode(longCode));
        Assert.Contains("less than 50", exception.Message);
    }

    [Fact]
    public void Constructor_WhenCodeIs50Characters_ShouldSucceed()
    {
        // Arrange
        var maxLengthCode = new string('A', 50);

        // Act
        var resourceCode = new ResourceCode(maxLengthCode);

        // Assert
        Assert.Equal(maxLengthCode, resourceCode.Value);
    }

    [Fact]
    public void ToString_ShouldReturnValue()
    {
        // Arrange
        const string code = "CRANE01";
        var resourceCode = new ResourceCode(code);

        // Act
        var result = resourceCode.ToString();

        // Assert
        Assert.Equal(code, result);
    }

    [Fact]
    public void ImplicitConversion_ToString_ShouldReturnValue()
    {
        // Arrange
        var resourceCode = new ResourceCode("CRANE01");

        // Act
        string? result = resourceCode;

        // Assert
        Assert.Equal("CRANE01", result);
    }

    [Fact]
    public void ImplicitConversion_ToString_WhenNull_ShouldReturnNull()
    {
        // Arrange
        ResourceCode? resourceCode = null;

        // Act
        string? result = resourceCode;

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public void ExplicitConversion_FromString_ShouldCreateResourceCode()
    {
        // Arrange
        const string code = "CRANE01";

        // Act
        var resourceCode = (ResourceCode)code;

        // Assert
        Assert.NotNull(resourceCode);
        Assert.Equal(code, resourceCode.Value);
    }
}
