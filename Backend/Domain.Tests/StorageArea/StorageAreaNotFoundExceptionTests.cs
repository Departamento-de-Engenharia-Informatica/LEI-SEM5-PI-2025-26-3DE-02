using Domain.StorageArea;
using Xunit;

namespace Domain.Tests.StorageArea;

/// <summary>
/// Unit tests for StorageAreaNotFoundException
/// </summary>
public class StorageAreaNotFoundExceptionTests
{
    [Fact]
    public void Constructor_WithMessage_CreatesException()
    {
        // Arrange
        var message = "Storage area with ID 'abc-123' not found";

        // Act
        var exception = new StorageAreaNotFoundException(message);

        // Assert
        Assert.NotNull(exception);
        Assert.Equal(message, exception.Message);
    }

    [Fact]
    public void Constructor_DefaultMessage_CreatesException()
    {
        // Act
        var exception = new StorageAreaNotFoundException("Storage area not found");

        // Assert
        Assert.NotNull(exception);
        Assert.Contains("Storage area not found", exception.Message);
    }

    [Fact]
    public void Exception_CanBeThrown()
    {
        // Arrange
        var message = "Test exception";

        // Act & Assert
        void ThrowException() => throw new StorageAreaNotFoundException(message);
        
        var exception = Assert.Throws<StorageAreaNotFoundException>(ThrowException);
        Assert.Equal(message, exception.Message);
    }

    [Fact]
    public void Exception_CanBeCaught()
    {
        // Arrange
        var message = "Caught exception";
        var exceptionCaught = false;

        // Act
        try
        {
            throw new StorageAreaNotFoundException(message);
        }
        catch (StorageAreaNotFoundException ex)
        {
            exceptionCaught = true;
            Assert.Equal(message, ex.Message);
        }

        // Assert
        Assert.True(exceptionCaught);
    }

    [Fact]
    public void Exception_WithGuidInMessage_PreservesGuid()
    {
        // Arrange
        var guid = Guid.NewGuid();
        var message = $"Storage area with ID '{guid}' not found";

        // Act
        var exception = new StorageAreaNotFoundException(message);

        // Assert
        Assert.Contains(guid.ToString(), exception.Message);
    }
}
