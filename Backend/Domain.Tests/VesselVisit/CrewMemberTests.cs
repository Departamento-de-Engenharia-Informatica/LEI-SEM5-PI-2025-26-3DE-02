using Domain.VesselVisit;

namespace Domain.Tests.VesselVisit;

public class CrewMemberTests
{
    #region Constructor Tests

    [Fact]
    public void Constructor_WithValidData_ShouldCreateCrewMember()
    {
        // Arrange
        var name = "John Smith";
        var citizenId = new CitizenID("PT123456");
        var nationality = "PT";

        // Act
        var crewMember = new CrewMember(name, citizenId, nationality);

        // Assert
        Assert.Equal(name, crewMember.Name);
        Assert.Equal(citizenId, crewMember.CitizenId);
        Assert.Equal(nationality, crewMember.Nationality);
    }

    [Fact]
    public void Constructor_WithNullName_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new CrewMember(null!, new CitizenID("PT123456"), "PT"));
        Assert.Contains("Crew member name is required", exception.Message);
    }

    [Fact]
    public void Constructor_WithEmptyName_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new CrewMember("", new CitizenID("PT123456"), "PT"));
        Assert.Contains("Crew member name is required", exception.Message);
    }

    [Fact]
    public void Constructor_WithWhitespaceName_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new CrewMember("   ", new CitizenID("PT123456"), "PT"));
        Assert.Contains("Crew member name is required", exception.Message);
    }

    [Fact]
    public void Constructor_WithNullCitizenId_ShouldThrowArgumentNullException()
    {
        // Act & Assert
        Assert.Throws<ArgumentNullException>(() => 
            new CrewMember("John Smith", null!, "PT"));
    }

    [Fact]
    public void Constructor_WithNullNationality_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new CrewMember("John Smith", new CitizenID("PT123456"), null!));
        Assert.Contains("Crew member nationality is required", exception.Message);
    }

    [Fact]
    public void Constructor_WithEmptyNationality_ShouldThrowArgumentException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new CrewMember("John Smith", new CitizenID("PT123456"), ""));
        Assert.Contains("Crew member nationality is required", exception.Message);
    }

    #endregion

    #region Different Nationalities Tests

    [Fact]
    public void Constructor_WithPortugueseNationality_ShouldCreateCrewMember()
    {
        // Act
        var crewMember = new CrewMember("João Silva", new CitizenID("PT123456"), "PT");

        // Assert
        Assert.Equal("PT", crewMember.Nationality);
    }

    [Fact]
    public void Constructor_WithSpanishNationality_ShouldCreateCrewMember()
    {
        // Act
        var crewMember = new CrewMember("Carlos García", new CitizenID("ES789012"), "ES");

        // Assert
        Assert.Equal("ES", crewMember.Nationality);
    }

    [Fact]
    public void Constructor_WithFrenchNationality_ShouldCreateCrewMember()
    {
        // Act
        var crewMember = new CrewMember("Jean Dupont", new CitizenID("FR345678"), "FR");

        // Assert
        Assert.Equal("FR", crewMember.Nationality);
    }

    [Fact]
    public void Constructor_WithGermanNationality_ShouldCreateCrewMember()
    {
        // Act
        var crewMember = new CrewMember("Hans Mueller", new CitizenID("DE901234"), "DE");

        // Assert
        Assert.Equal("DE", crewMember.Nationality);
    }

    #endregion

    #region Equality Tests

    [Fact]
    public void Equals_WithSameData_ShouldReturnTrue()
    {
        // Arrange
        var citizenId = new CitizenID("PT123456");
        var crewMember1 = new CrewMember("John Smith", citizenId, "PT");
        var crewMember2 = new CrewMember("John Smith", citizenId, "PT");

        // Act & Assert
        Assert.Equal(crewMember1, crewMember2);
    }

    [Fact]
    public void Equals_WithDifferentCitizenId_ShouldReturnFalse()
    {
        // Arrange
        var crewMember1 = new CrewMember("John Smith", new CitizenID("PT123456"), "PT");
        var crewMember2 = new CrewMember("John Smith", new CitizenID("PT789012"), "PT");

        // Act & Assert
        Assert.NotEqual(crewMember1, crewMember2);
    }

    [Fact]
    public void Equals_WithDifferentName_ShouldReturnFalse()
    {
        // Arrange
        var citizenId = new CitizenID("PT123456");
        var crewMember1 = new CrewMember("John Smith", citizenId, "PT");
        var crewMember2 = new CrewMember("Jane Doe", citizenId, "PT");

        // Act & Assert
        Assert.NotEqual(crewMember1, crewMember2);
    }

    #endregion
}
