using Application.VesselVisit.Dtos;
using Domain.VesselVisit;

namespace Application.Tests.VesselVisit;

public class DtoValidationTests
{
    #region CreateVesselVisitDto Tests

    [Fact]
    public void CreateVesselVisitDto_Validate_WithValidDates_ShouldNotThrow()
    {
        // Arrange
        var dto = new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2),
            123,
            null,
            null);

        // Act & Assert
        var exception = Record.Exception(() => dto.Validate());
        Assert.Null(exception);
    }

    [Fact]
    public void CreateVesselVisitDto_Validate_WithDepartureBeforeArrival_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(2),
            DateTimeOffset.UtcNow.AddDays(1),
            123,
            null,
            null);

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Estimated departure must be after estimated arrival", exception.Message);
    }

    [Fact]
    public void CreateVesselVisitDto_Validate_WithEqualDates_ShouldThrowArgumentException()
    {
        // Arrange
        var arrival = DateTimeOffset.UtcNow.AddDays(1);
        var dto = new CreateVesselVisitDto(
            "IMO 9074729",
            arrival,
            arrival,
            123,
            null,
            null);

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Estimated departure must be after estimated arrival", exception.Message);
    }

    [Fact]
    public void CreateVesselVisitDto_WithCargoManifests_ShouldRetainData()
    {
        // Arrange
        var containers = new List<CreateContainerDto>
        {
            new CreateContainerDto("MSKU3881445", "Refrigerated fruit", CargoType.Reefer, 5, 8, 3)
        };
        var manifests = new List<CreateCargoManifestDto>
        {
            new CreateCargoManifestDto(ManifestType.Loading, containers)
        };

        // Act
        var dto = new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2),
            123,
            manifests,
            null);

        // Assert
        Assert.NotNull(dto.CargoManifests);
        Assert.Single(dto.CargoManifests);
        Assert.Equal(ManifestType.Loading, dto.CargoManifests[0].ManifestType);
    }

    [Fact]
    public void CreateVesselVisitDto_WithCrewMembers_ShouldRetainData()
    {
        // Arrange
        var crewMembers = new List<CreateCrewMemberDto>
        {
            new CreateCrewMemberDto("John Smith", "PT123456", "PT")
        };

        // Act
        var dto = new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2),
            123,
            null,
            crewMembers);

        // Assert
        Assert.NotNull(dto.CrewMembers);
        Assert.Single(dto.CrewMembers);
        Assert.Equal("John Smith", dto.CrewMembers[0].Name);
    }

    #endregion

    #region UpdateVesselVisitDto Tests

    [Fact]
    public void UpdateVesselVisitDto_Validate_WithValidDates_ShouldNotThrow()
    {
        // Arrange
        var dto = new UpdateVesselVisitDto(
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2));

        // Act & Assert
        var exception = Record.Exception(() => dto.Validate());
        Assert.Null(exception);
    }

    [Fact]
    public void UpdateVesselVisitDto_Validate_WithDepartureBeforeArrival_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new UpdateVesselVisitDto(
            DateTimeOffset.UtcNow.AddDays(2),
            DateTimeOffset.UtcNow.AddDays(1));

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Estimated departure must be after estimated arrival", exception.Message);
    }

    [Fact]
    public void UpdateVesselVisitDto_Validate_WithEqualDates_ShouldThrowArgumentException()
    {
        // Arrange
        var arrival = DateTimeOffset.UtcNow.AddDays(1);
        var dto = new UpdateVesselVisitDto(arrival, arrival);

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Estimated departure must be after estimated arrival", exception.Message);
    }

    #endregion

    #region ApproveVesselVisitDto Tests

    [Fact]
    public void ApproveVesselVisitDto_Validate_WithValidData_ShouldNotThrow()
    {
        // Arrange
        var dto = new ApproveVesselVisitDto { OfficerId = 1, DockId = 1 };

        // Act & Assert
        var exception = Record.Exception(() => dto.Validate());
        Assert.Null(exception);
    }

    [Fact]
    public void ApproveVesselVisitDto_Validate_WithZeroOfficerId_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new ApproveVesselVisitDto { OfficerId = 0, DockId = 1 };

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Officer ID is required and must be greater than 0", exception.Message);
    }

    [Fact]
    public void ApproveVesselVisitDto_Validate_WithNegativeOfficerId_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new ApproveVesselVisitDto { OfficerId = -1, DockId = 1 };

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Officer ID is required and must be greater than 0", exception.Message);
    }

    [Fact]
    public void ApproveVesselVisitDto_Validate_WithZeroDockId_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new ApproveVesselVisitDto { OfficerId = 1, DockId = 0 };

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Dock ID is required and must be greater than 0", exception.Message);
    }

    [Fact]
    public void ApproveVesselVisitDto_Validate_WithNegativeDockId_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new ApproveVesselVisitDto { OfficerId = 1, DockId = -1 };

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Dock ID is required and must be greater than 0", exception.Message);
    }

    #endregion

    #region RejectVesselVisitDto Tests

    [Fact]
    public void RejectVesselVisitDto_Validate_WithValidData_ShouldNotThrow()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            OfficerId = 1, 
            RejectionReason = "Incomplete documentation provided by the agent" 
        };

        // Act & Assert
        var exception = Record.Exception(() => dto.Validate());
        Assert.Null(exception);
    }

    [Fact]
    public void RejectVesselVisitDto_Validate_WithZeroOfficerId_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            OfficerId = 0, 
            RejectionReason = "Incomplete documentation" 
        };

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Officer ID is required and must be greater than 0", exception.Message);
    }

    [Fact]
    public void RejectVesselVisitDto_Validate_WithNegativeOfficerId_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            OfficerId = -1, 
            RejectionReason = "Incomplete documentation" 
        };

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Officer ID is required and must be greater than 0", exception.Message);
    }

    [Fact]
    public void RejectVesselVisitDto_Validate_WithNullRejectionReason_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            OfficerId = 1, 
            RejectionReason = null! 
        };

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Rejection reason is required", exception.Message);
    }

    [Fact]
    public void RejectVesselVisitDto_Validate_WithEmptyRejectionReason_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            OfficerId = 1, 
            RejectionReason = "" 
        };

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Rejection reason is required", exception.Message);
    }

    [Fact]
    public void RejectVesselVisitDto_Validate_WithWhitespaceRejectionReason_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            OfficerId = 1, 
            RejectionReason = "   " 
        };

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Rejection reason is required", exception.Message);
    }

    [Fact]
    public void RejectVesselVisitDto_Validate_WithShortRejectionReason_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            OfficerId = 1, 
            RejectionReason = "Short" 
        };

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => dto.Validate());
        Assert.Contains("Rejection reason must be at least 10 characters", exception.Message);
    }

    [Fact]
    public void RejectVesselVisitDto_Validate_WithExactly10CharacterReason_ShouldNotThrow()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            OfficerId = 1, 
            RejectionReason = "1234567890" // Exactly 10 characters
        };

        // Act & Assert
        var exception = Record.Exception(() => dto.Validate());
        Assert.Null(exception);
    }

    [Fact]
    public void RejectVesselVisitDto_Validate_WithLongRejectionReason_ShouldNotThrow()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            OfficerId = 1, 
            RejectionReason = "This is a very detailed rejection reason that provides comprehensive information about why the vessel visit notification was rejected by the Port Authority Officer" 
        };

        // Act & Assert
        var exception = Record.Exception(() => dto.Validate());
        Assert.Null(exception);
    }

    #endregion

    #region CreateCargoManifestDto Tests

    [Fact]
    public void CreateCargoManifestDto_WithContainers_ShouldRetainData()
    {
        // Arrange
        var containers = new List<CreateContainerDto>
        {
            new CreateContainerDto("MSKU3881445", "Refrigerated fruit", CargoType.Reefer, 5, 8, 3),
            new CreateContainerDto("CMAU1234567", "Electronics", CargoType.Electronics, 6, 12, 2)
        };

        // Act
        var dto = new CreateCargoManifestDto(ManifestType.Loading, containers);

        // Assert
        Assert.Equal(ManifestType.Loading, dto.ManifestType);
        Assert.NotNull(dto.Containers);
        Assert.Equal(2, dto.Containers.Count);
    }

    [Fact]
    public void CreateCargoManifestDto_WithUnloadingType_ShouldRetainData()
    {
        // Arrange
        var containers = new List<CreateContainerDto>
        {
            new CreateContainerDto("MSKU3881445", "Refrigerated fruit", CargoType.Reefer, 5, 8, 3)
        };

        // Act
        var dto = new CreateCargoManifestDto(ManifestType.Unloading, containers);

        // Assert
        Assert.Equal(ManifestType.Unloading, dto.ManifestType);
    }

    #endregion

    #region CreateContainerDto Tests

    [Fact]
    public void CreateContainerDto_ShouldRetainAllData()
    {
        // Arrange & Act
        var dto = new CreateContainerDto(
            "MSKU3881445",
            "Refrigerated fruit",
            CargoType.Reefer,
            5,
            8,
            3);

        // Assert
        Assert.Equal("MSKU3881445", dto.ContainerID);
        Assert.Equal("Refrigerated fruit", dto.CargoDescription);
        Assert.Equal(CargoType.Reefer, dto.CargoType);
        Assert.Equal(5, dto.Bay);
        Assert.Equal(8, dto.Row);
        Assert.Equal(3, dto.Tier);
    }

    [Theory]
    [InlineData(CargoType.General)]
    [InlineData(CargoType.Reefer)]
    [InlineData(CargoType.Hazmat)]
    [InlineData(CargoType.Oversized)]
    [InlineData(CargoType.Electronics)]
    [InlineData(CargoType.Other)]
    public void CreateContainerDto_WithDifferentCargoTypes_ShouldRetainCargoType(CargoType cargoType)
    {
        // Arrange & Act
        var dto = new CreateContainerDto(
            "ABC1234567",
            "Test cargo",
            cargoType,
            5,
            8,
            3);

        // Assert
        Assert.Equal(cargoType, dto.CargoType);
    }

    #endregion

    #region CreateCrewMemberDto Tests

    [Fact]
    public void CreateCrewMemberDto_ShouldRetainAllData()
    {
        // Arrange & Act
        var dto = new CreateCrewMemberDto("John Smith", "PT123456", "PT");

        // Assert
        Assert.Equal("John Smith", dto.Name);
        Assert.Equal("PT123456", dto.CitizenID);
        Assert.Equal("PT", dto.Nationality);
    }

    [Fact]
    public void CreateCrewMemberDto_WithDifferentData_ShouldRetainData()
    {
        // Arrange & Act
        var dto = new CreateCrewMemberDto("Maria Garcia", "ES789012", "ES");

        // Assert
        Assert.Equal("Maria Garcia", dto.Name);
        Assert.Equal("ES789012", dto.CitizenID);
        Assert.Equal("ES", dto.Nationality);
    }

    #endregion
}
