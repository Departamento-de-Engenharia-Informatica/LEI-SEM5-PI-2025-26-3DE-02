using Domain.Resource;

namespace Domain.Tests.Resource;

public class SetupTimeTests
{
    [Theory]
    [InlineData(0)]
    [InlineData(1)]
    [InlineData(30)]
    [InlineData(60)]
    [InlineData(1440)]
    public void Constructor_WhenValidMinutes_ShouldCreateInstanceWithCorrectValue(int minutes)
    {
        // Act
        var setupTime = new SetupTime(minutes);

        // Assert
        Assert.NotNull(setupTime);
        Assert.Equal(minutes, setupTime.Minutes);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(-10)]
    [InlineData(-100)]
    public void Constructor_WhenNegativeMinutes_ShouldThrowArgumentException(int minutes)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new SetupTime(minutes));
        Assert.Contains("non-negative", exception.Message);
    }

    [Theory]
    [InlineData(1441)]
    [InlineData(2000)]
    [InlineData(10000)]
    public void Constructor_WhenMinutesExceed1440_ShouldThrowArgumentException(int minutes)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new SetupTime(minutes));
        Assert.Contains("cannot exceed 1440 minutes", exception.Message);
    }

    [Theory]
    [InlineData(30, 30)]
    [InlineData(60, 60)]
    [InlineData(120, 120)]
    public void ToMinutes_ShouldReturnCorrectValue(int minutes, int expected)
    {
        // Arrange
        var setupTime = new SetupTime(minutes);

        // Act
        var result = setupTime.ToMinutes();

        // Assert
        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData(0, 0)]
    [InlineData(60, 1)]
    [InlineData(90, 1.5)]
    [InlineData(120, 2)]
    public void ToHours_ShouldReturnCorrectValue(int minutes, double expectedHours)
    {
        // Arrange
        var setupTime = new SetupTime(minutes);

        // Act
        var result = setupTime.ToHours();

        // Assert
        Assert.Equal(expectedHours, result);
    }

    [Theory]
    [InlineData(0, 0)]
    [InlineData(1, 60)]
    [InlineData(2, 120)]
    [InlineData(30, 1800)]
    public void ToSeconds_ShouldReturnCorrectValue(int minutes, int expectedSeconds)
    {
        // Arrange
        var setupTime = new SetupTime(minutes);

        // Act
        var result = setupTime.ToSeconds();

        // Assert
        Assert.Equal(expectedSeconds, result);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(30)]
    [InlineData(120)]
    public void ToTimeSpan_ShouldReturnCorrectTimeSpan(int minutes)
    {
        // Arrange
        var setupTime = new SetupTime(minutes);
        var expectedTimeSpan = TimeSpan.FromMinutes(minutes);

        // Act
        var result = setupTime.ToTimeSpan();

        // Assert
        Assert.Equal(expectedTimeSpan, result);
    }

    [Theory]
    [InlineData(30)]
    [InlineData(60)]
    [InlineData(120)]
    public void FromMinutes_ShouldCreateSetupTime(int minutes)
    {
        // Act
        var setupTime = SetupTime.FromMinutes(minutes);

        // Assert
        Assert.Equal(minutes, setupTime.Minutes);
    }

    [Theory]
    [InlineData(1, 60)]
    [InlineData(2, 120)]
    [InlineData(0.5, 30)]
    [InlineData(1.5, 90)]
    public void FromHours_ShouldCreateSetupTimeWithCorrectMinutes(double hours, int expectedMinutes)
    {
        // Act
        var setupTime = SetupTime.FromHours(hours);

        // Assert
        Assert.Equal(expectedMinutes, setupTime.Minutes);
    }

    [Fact]
    public void FromHours_WhenNegative_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => SetupTime.FromHours(-1));
        Assert.Contains("non-negative", exception.Message);
    }

    [Theory]
    [InlineData(60, 1)]
    [InlineData(120, 2)]
    [InlineData(1800, 30)]
    public void FromSeconds_ShouldCreateSetupTimeWithCorrectMinutes(int seconds, int expectedMinutes)
    {
        // Act
        var setupTime = SetupTime.FromSeconds(seconds);

        // Assert
        Assert.Equal(expectedMinutes, setupTime.Minutes);
    }

    [Fact]
    public void FromSeconds_WhenNegative_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => SetupTime.FromSeconds(-1));
        Assert.Contains("non-negative", exception.Message);
    }

    [Theory]
    [InlineData(30, "30 minutes")]
    [InlineData(60, "60 minutes")]
    [InlineData(120, "120 minutes")]
    public void ToString_ShouldReturnFormattedString(int minutes, string expected)
    {
        // Arrange
        var setupTime = new SetupTime(minutes);

        // Act
        var result = setupTime.ToString();

        // Assert
        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData(30, "30 minutes")]
    [InlineData(59, "59 minutes")]
    [InlineData(60, "1 hour")]
    [InlineData(120, "2 hours")]
    [InlineData(90, "1 hour 30 minutes")]
    [InlineData(150, "2 hours 30 minutes")]
    [InlineData(61, "1 hour 1 minute")]
    [InlineData(121, "2 hours 1 minute")]
    public void ToFormattedString_ShouldReturnHumanReadableFormat(int minutes, string expected)
    {
        // Arrange
        var setupTime = new SetupTime(minutes);

        // Act
        var result = setupTime.ToFormattedString();

        // Assert
        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData(30, 20, 50)]
    [InlineData(60, 60, 120)]
    [InlineData(100, 200, 300)]
    public void AddOperator_ShouldAddMinutes(int minutes1, int minutes2, int expected)
    {
        // Arrange
        var setupTime1 = new SetupTime(minutes1);
        var setupTime2 = new SetupTime(minutes2);

        // Act
        var result = setupTime1 + setupTime2;

        // Assert
        Assert.Equal(expected, result.Minutes);
    }

    [Theory]
    [InlineData(50, 20, 30)]
    [InlineData(120, 60, 60)]
    [InlineData(100, 100, 0)]
    public void SubtractOperator_ShouldSubtractMinutes(int minutes1, int minutes2, int expected)
    {
        // Arrange
        var setupTime1 = new SetupTime(minutes1);
        var setupTime2 = new SetupTime(minutes2);

        // Act
        var result = setupTime1 - setupTime2;

        // Assert
        Assert.Equal(expected, result.Minutes);
    }

    [Fact]
    public void SubtractOperator_WhenResultIsNegative_ShouldReturnZero()
    {
        // Arrange
        var setupTime1 = new SetupTime(20);
        var setupTime2 = new SetupTime(50);

        // Act
        var result = setupTime1 - setupTime2;

        // Assert
        Assert.Equal(0, result.Minutes);
    }

    [Theory]
    [InlineData(60, 30, true)]
    [InlineData(30, 60, false)]
    [InlineData(30, 30, false)]
    public void GreaterThanOperator_ShouldCompareCorrectly(int minutes1, int minutes2, bool expected)
    {
        // Arrange
        var setupTime1 = new SetupTime(minutes1);
        var setupTime2 = new SetupTime(minutes2);

        // Act
        var result = setupTime1 > setupTime2;

        // Assert
        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData(30, 60, true)]
    [InlineData(60, 30, false)]
    [InlineData(30, 30, false)]
    public void LessThanOperator_ShouldCompareCorrectly(int minutes1, int minutes2, bool expected)
    {
        // Arrange
        var setupTime1 = new SetupTime(minutes1);
        var setupTime2 = new SetupTime(minutes2);

        // Act
        var result = setupTime1 < setupTime2;

        // Assert
        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData(60, 30, true)]
    [InlineData(30, 60, false)]
    [InlineData(30, 30, true)]
    public void GreaterThanOrEqualOperator_ShouldCompareCorrectly(int minutes1, int minutes2, bool expected)
    {
        // Arrange
        var setupTime1 = new SetupTime(minutes1);
        var setupTime2 = new SetupTime(minutes2);

        // Act
        var result = setupTime1 >= setupTime2;

        // Assert
        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData(30, 60, true)]
    [InlineData(60, 30, false)]
    [InlineData(30, 30, true)]
    public void LessThanOrEqualOperator_ShouldCompareCorrectly(int minutes1, int minutes2, bool expected)
    {
        // Arrange
        var setupTime1 = new SetupTime(minutes1);
        var setupTime2 = new SetupTime(minutes2);

        // Act
        var result = setupTime1 <= setupTime2;

        // Assert
        Assert.Equal(expected, result);
    }
}
