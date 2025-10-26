using Domain.Staff;
using Xunit;

namespace Domain.Tests.Staff;

/// <summary>
/// Unit tests for QualificationAlreadyExistsException
/// </summary>
public class QualificationAlreadyExistsExceptionTests
{
    [Fact]
    public void Constructor_WithCode_CreatesException()
    {
        // Arrange
        var code = "Q001";

        // Act
        var exception = new QualificationAlreadyExistsException(code);

        // Assert
        Assert.NotNull(exception);
        Assert.Contains(code, exception.Message);
        Assert.Contains("already exists", exception.Message);
    }

    [Fact]
    public void Constructor_WithCode_FormatsMessage()
    {
        // Arrange
        var code = "TEST-CODE";
        var expectedMessage = $"Qualification with code '{code}' already exists.";

        // Act
        var exception = new QualificationAlreadyExistsException(code);

        // Assert
        Assert.Equal(expectedMessage, exception.Message);
    }

    [Fact]
    public void Exception_CanBeThrown()
    {
        // Arrange
        var code = "Q002";

        // Act & Assert
        void ThrowException() => throw new QualificationAlreadyExistsException(code);
        
        var exception = Assert.Throws<QualificationAlreadyExistsException>(ThrowException);
        Assert.Contains(code, exception.Message);
    }

    [Fact]
    public void Exception_CanBeCaught()
    {
        // Arrange
        var code = "Q003";
        var exceptionCaught = false;

        // Act
        try
        {
            throw new QualificationAlreadyExistsException(code);
        }
        catch (QualificationAlreadyExistsException ex)
        {
            exceptionCaught = true;
            Assert.Contains(code, ex.Message);
        }

        // Assert
        Assert.True(exceptionCaught);
    }
}
