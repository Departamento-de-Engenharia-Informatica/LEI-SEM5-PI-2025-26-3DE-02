using Domain.Resource;

namespace Domain.Tests.Resource;

public class GenericCapacityTests
{
    [Theory]
    [InlineData("Standard operational capacity")]
    [InlineData("High-performance mode")]
    [InlineData("Limited capacity due to weather conditions")]
    public void Constructor_WhenValidDescription_ShouldCreateInstanceWithCorrectValue(
        string description)
    {
        // Act
        var capacity = new GenericCapacity(description);

        // Assert
        Assert.NotNull(capacity);
        Assert.Equal(description, capacity.Description);
    }

    [Theory]
    [InlineData("  Standard capacity  ", "Standard capacity")]
    [InlineData("\tHigh performance\t", "High performance")]
    public void Constructor_WhenDescriptionHasWhitespace_ShouldTrim(
        string input, string expected)
    {
        // Act
        var capacity = new GenericCapacity(input);

        // Assert
        Assert.Equal(expected, capacity.Description);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("\t")]
    public void Constructor_WhenDescriptionIsEmptyOrWhitespace_ShouldThrowArgumentException(
        string invalidDescription)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new GenericCapacity(invalidDescription));
        
        Assert.Contains("cannot be empty", exception.Message);
    }

    [Fact]
    public void Constructor_WhenDescriptionExceeds200Characters_ShouldThrowArgumentException()
    {
        // Arrange
        var longDescription = new string('A', 201);

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new GenericCapacity(longDescription));
        
        Assert.Contains("cannot exceed 200 characters", exception.Message);
    }

    [Fact]
    public void Constructor_WhenDescriptionIs200Characters_ShouldSucceed()
    {
        // Arrange
        var maxLengthDescription = new string('A', 200);

        // Act
        var capacity = new GenericCapacity(maxLengthDescription);

        // Assert
        Assert.Equal(maxLengthDescription, capacity.Description);
    }

    [Theory]
    [InlineData("Standard capacity")]
    [InlineData("High-performance operation")]
    public void GetDescription_ShouldReturnDescription(string description)
    {
        // Arrange
        var capacity = new GenericCapacity(description);

        // Act
        var result = capacity.GetDescription();

        // Assert
        Assert.Equal(description, result);
    }
}
