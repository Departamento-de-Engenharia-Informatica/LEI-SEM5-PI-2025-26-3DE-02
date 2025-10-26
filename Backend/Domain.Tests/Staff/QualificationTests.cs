using Domain.Staff;
using Xunit;

namespace Domain.Tests.Staff;

/// <summary>
/// Testes unitários para a entidade Qualification.
/// </summary>
public class QualificationTests
{
    [Fact]
    public void Constructor_ValidParameters_CreatesQualification()
    {
        var qualification = new Qualification("CRANE_OP", "Crane Operator");

        Assert.NotNull(qualification);
        Assert.Equal("CRANE_OP", qualification.Code);
        Assert.Equal("Crane Operator", qualification.Name);
        Assert.NotNull(qualification.Id);
        Assert.True(qualification.CreatedAt <= DateTime.UtcNow);
        Assert.True(qualification.UpdatedAt <= DateTime.UtcNow);
    }

    [Fact]
    public void Constructor_NullCode_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => new Qualification(null!, "Name"));
    }

    [Fact]
    public void Constructor_EmptyCode_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => new Qualification("", "Name"));
    }

    [Fact]
    public void Constructor_WhitespaceCode_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => new Qualification("   ", "Name"));
    }

    [Fact]
    public void Constructor_NullName_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => new Qualification("CODE", null!));
    }

    [Fact]
    public void Constructor_EmptyName_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => new Qualification("CODE", ""));
    }

    [Fact]
    public void Constructor_WhitespaceName_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => new Qualification("CODE", "   "));
    }

    [Fact]
    public void Update_ValidParameters_UpdatesCodeAndName()
    {
        var qualification = new Qualification("OLD_CODE", "Old Name");
        var originalCreatedAt = qualification.CreatedAt;
        
        // Small delay to ensure UpdatedAt changes
        System.Threading.Thread.Sleep(10);
        
        qualification.Update("NEW_CODE", "New Name");

        Assert.Equal("NEW_CODE", qualification.Code);
        Assert.Equal("New Name", qualification.Name);
        Assert.Equal(originalCreatedAt, qualification.CreatedAt);
        Assert.True(qualification.UpdatedAt > originalCreatedAt);
    }

    [Fact]
    public void Update_NullCode_ThrowsArgumentException()
    {
        var qualification = new Qualification("CODE", "Name");
        Assert.Throws<ArgumentException>(() => qualification.Update(null!, "Name"));
    }

    [Fact]
    public void Update_EmptyCode_ThrowsArgumentException()
    {
        var qualification = new Qualification("CODE", "Name");
        Assert.Throws<ArgumentException>(() => qualification.Update("", "Name"));
    }

    [Fact]
    public void Update_NullName_ThrowsArgumentException()
    {
        var qualification = new Qualification("CODE", "Name");
        Assert.Throws<ArgumentException>(() => qualification.Update("CODE", null!));
    }

    [Fact]
    public void Update_EmptyName_ThrowsArgumentException()
    {
        var qualification = new Qualification("CODE", "Name");
        Assert.Throws<ArgumentException>(() => qualification.Update("CODE", ""));
    }
}
