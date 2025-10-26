using Domain.Staff;
using Xunit;

namespace Domain.Tests.Staff;

/// <summary>
/// Unit tests for QualificationNotFoundException
/// </summary>
public class QualificationNotFoundExceptionTests
{
    [Fact]
    public void Constructor_WithGuid_CreatesException()
    {
        // Arrange
        var id = Guid.NewGuid();

        // Act
        var exception = new QualificationNotFoundException(id);

        // Assert
        Assert.NotNull(exception);
        Assert.Contains(id.ToString(), exception.Message);
        Assert.Contains("not found", exception.Message);
    }

    [Fact]
    public void Constructor_WithQualificationId_CreatesException()
    {
        // Arrange
        var id = new QualificationId(Guid.NewGuid());

        // Act
        var exception = new QualificationNotFoundException(id);

        // Assert
        Assert.NotNull(exception);
        Assert.Contains(id.AsString(), exception.Message);
        Assert.Contains("not found", exception.Message);
    }

    [Fact]
    public void Constructor_WithCode_CreatesException()
    {
        // Arrange
        var code = "Q123";

        // Act
        var exception = new QualificationNotFoundException(code);

        // Assert
        Assert.NotNull(exception);
        Assert.Contains(code, exception.Message);
        Assert.Contains("not found", exception.Message);
    }

    [Fact]
    public void Exception_CanBeThrown()
    {
        // Arrange
        var code = "Q456";

        // Act & Assert
        void ThrowException() => throw new QualificationNotFoundException(code);
        
        var exception = Assert.Throws<QualificationNotFoundException>(ThrowException);
        Assert.Contains(code, exception.Message);
    }

    [Fact]
    public void Exception_CanBeCaught()
    {
        // Arrange
        var id = Guid.NewGuid();
        var exceptionCaught = false;

        // Act
        try
        {
            throw new QualificationNotFoundException(id);
        }
        catch (QualificationNotFoundException ex)
        {
            exceptionCaught = true;
            Assert.Contains(id.ToString(), ex.Message);
        }

        // Assert
        Assert.True(exceptionCaught);
    }
}
