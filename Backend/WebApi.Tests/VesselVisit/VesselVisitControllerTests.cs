using Application.VesselVisit;
using Application.VesselVisit.Dtos;
using Domain.Auth;
using Domain.VesselVisit;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using WebApi.Controllers;

namespace WebApi.Tests.VesselVisit;

public class VesselVisitControllerTests
{
    private readonly Mock<IVesselVisitService> _mockService;
    private readonly VesselVisitController _controller;
    private readonly UserId _testUserId;
    private readonly Role _testUserRole;

    public VesselVisitControllerTests()
    {
        _mockService = new Mock<IVesselVisitService>();
        _controller = new VesselVisitController(_mockService.Object);
        _testUserId = new UserId(Guid.NewGuid());
        _testUserRole = Role.Administrator;
        
        // Setup HttpContext with UserId and Role
        var httpContext = new DefaultHttpContext();
        httpContext.Items["UserId"] = _testUserId.AsString();
        httpContext.Items["Role"] = _testUserRole.ToString();
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = httpContext
        };
    }

    #region GetAll Tests

    [Fact]
    public async Task GetAll_WithoutFilters_ReturnsOkWithAllVesselVisits()
    {
        // Arrange
        var expectedVisits = new List<VesselVisitDto>
        {
            CreateVesselVisitDto(1, "IMO 9074729", VesselVisitStatus.Approved),
            CreateVesselVisitDto(2, "IMO 9123456", VesselVisitStatus.Submitted)
        };
        _mockService.Setup(s => s.GetAll(It.IsAny<UserId>(), It.IsAny<Role>()))
            .ReturnsAsync(expectedVisits);

        // Act
        var result = await _controller.GetAll(null, null, null, null);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualVisits = Assert.IsType<List<VesselVisitDto>>(okResult.Value);
        Assert.Equal(2, actualVisits.Count);
        _mockService.Verify(s => s.GetAll(It.IsAny<UserId>(), It.IsAny<Role>()), Times.Once);
    }

    [Fact]
    public async Task GetAll_WithImoNumber_ReturnsOkWithFilteredVesselVisits()
    {
        // Arrange
        var imoNumber = "IMO 9074729";
        var expectedVisits = new List<VesselVisitDto>
        {
            CreateVesselVisitDto(1, imoNumber, VesselVisitStatus.Approved)
        };
        _mockService.Setup(s => s.GetByImoNumber(imoNumber, It.IsAny<UserId>(), It.IsAny<Role>()))
            .ReturnsAsync(expectedVisits);

        // Act
        var result = await _controller.GetAll(imoNumber, null, null, null);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualVisits = Assert.IsType<List<VesselVisitDto>>(okResult.Value);
        Assert.Single(actualVisits);
        Assert.Equal(imoNumber, actualVisits[0].ImoNumber);
        _mockService.Verify(s => s.GetByImoNumber(imoNumber, It.IsAny<UserId>(), It.IsAny<Role>()), Times.Once);
        _mockService.Verify(s => s.GetAll(It.IsAny<UserId>(), It.IsAny<Role>()), Times.Never);
    }

    [Fact]
    public async Task GetAll_WithStatus_ReturnsOkWithFilteredVesselVisits()
    {
        // Arrange
        var status = VesselVisitStatus.Submitted;
        var expectedVisits = new List<VesselVisitDto>
        {
            CreateVesselVisitDto(1, "IMO 9074729", status),
            CreateVesselVisitDto(2, "IMO 9123456", status)
        };
        _mockService.Setup(s => s.GetByStatus(status, It.IsAny<UserId>(), It.IsAny<Role>()))
            .ReturnsAsync(expectedVisits);

        // Act
        var result = await _controller.GetAll(null, status, null, null);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualVisits = Assert.IsType<List<VesselVisitDto>>(okResult.Value);
        Assert.Equal(2, actualVisits.Count);
        Assert.All(actualVisits, v => Assert.Equal(status, v.Status));
        _mockService.Verify(s => s.GetByStatus(status, It.IsAny<UserId>(), It.IsAny<Role>()), Times.Once);
    }

    [Fact]
    public async Task GetAll_WithTimeRange_ReturnsOkWithFilteredVesselVisits()
    {
        // Arrange
        var from = DateTime.UtcNow;
        var to = DateTime.UtcNow.AddDays(7);
        var expectedVisits = new List<VesselVisitDto>
        {
            CreateVesselVisitDto(1, "IMO 9074729", VesselVisitStatus.Approved),
            CreateVesselVisitDto(2, "IMO 9123456", VesselVisitStatus.Submitted)
        };
        _mockService.Setup(s => s.GetByTime(from, to, It.IsAny<UserId>(), It.IsAny<Role>()))
            .ReturnsAsync(expectedVisits);

        // Act
        var result = await _controller.GetAll(null, null, from, to);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualVisits = Assert.IsType<List<VesselVisitDto>>(okResult.Value);
        Assert.Equal(2, actualVisits.Count);
        _mockService.Verify(s => s.GetByTime(from, to, It.IsAny<UserId>(), It.IsAny<Role>()), Times.Once);
    }

    [Fact]
    public async Task GetAll_WithEmptyImoNumber_ReturnsOkWithAllVesselVisits()
    {
        // Arrange
        var expectedVisits = new List<VesselVisitDto>
        {
            CreateVesselVisitDto(1, "IMO 9074729", VesselVisitStatus.Approved)
        };
        _mockService.Setup(s => s.GetAll(It.IsAny<UserId>(), It.IsAny<Role>()))
            .ReturnsAsync(expectedVisits);

        // Act
        var result = await _controller.GetAll("", null, null, null);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        _mockService.Verify(s => s.GetAll(It.IsAny<UserId>(), It.IsAny<Role>()), Times.Once);
        _mockService.Verify(s => s.GetByImoNumber(It.IsAny<string>(), It.IsAny<UserId>(), It.IsAny<Role>()), Times.Never);
    }

    [Fact]
    public async Task GetAll_WhenServiceReturnsEmptyList_ReturnsOkWithEmptyList()
    {
        // Arrange
        _mockService.Setup(s => s.GetAll(It.IsAny<UserId>(), It.IsAny<Role>()))
            .ReturnsAsync(new List<VesselVisitDto>());

        // Act
        var result = await _controller.GetAll(null, null, null, null);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualVisits = Assert.IsType<List<VesselVisitDto>>(okResult.Value);
        Assert.Empty(actualVisits);
    }

    #endregion

    #region GetById Tests

    [Fact]
    public async Task GetById_ReturnsOkWithVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var expectedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.Approved);
        _mockService.Setup(s => s.GetById(vesselVisitId, It.IsAny<UserId>(), It.IsAny<Role>()))
            .ReturnsAsync(expectedVisit);

        // Act
        var result = await _controller.GetById(vesselVisitId);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualVisit = Assert.IsType<VesselVisitDto>(okResult.Value);
        Assert.Equal(vesselVisitId, actualVisit.Id);
        Assert.Equal("IMO 9074729", actualVisit.ImoNumber);
        _mockService.Verify(s => s.GetById(vesselVisitId, It.IsAny<UserId>(), It.IsAny<Role>()), Times.Once);
    }

    #endregion

    #region Create Tests

    [Fact]
    public async Task Create_ReturnsCreatedAtAction()
    {
        // Arrange
        var createDto = new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2),
            null,
            null);
        var createdVisit = CreateVesselVisitDto(1, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.Create(createDto, It.IsAny<UserId>()))
            .ReturnsAsync(createdVisit);

        // Act
        var result = await _controller.Create(createDto);

        // Assert
        var createdResult = Assert.IsType<CreatedAtActionResult>(result.Result);
        Assert.Equal(nameof(VesselVisitController.GetById), createdResult.ActionName);
        Assert.NotNull(createdResult.RouteValues);
        Assert.Equal(1, createdResult.RouteValues["id"]);
        var returnedVisit = Assert.IsType<VesselVisitDto>(createdResult.Value);
        Assert.Equal("IMO 9074729", returnedVisit.ImoNumber);
        _mockService.Verify(s => s.Create(createDto, It.IsAny<UserId>()), Times.Once);
    }

    [Fact]
    public async Task Create_WithCargoManifests_ReturnsCreatedAtAction()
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
        var createDto = new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2),
            manifests,
            null);
        var createdVisit = CreateVesselVisitDto(1, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.Create(createDto, It.IsAny<UserId>()))
            .ReturnsAsync(createdVisit);

        // Act
        var result = await _controller.Create(createDto);

        // Assert
        var createdResult = Assert.IsType<CreatedAtActionResult>(result.Result);
        _mockService.Verify(s => s.Create(createDto, It.IsAny<UserId>()), Times.Once);
    }

    [Fact]
    public async Task Create_WithCrewMembers_ReturnsCreatedAtAction()
    {
        // Arrange
        var crewMembers = new List<CreateCrewMemberDto>
        {
            new CreateCrewMemberDto("John Smith", "PT123456", "PT")
        };
        var createDto = new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2),
            null,
            crewMembers);
        var createdVisit = CreateVesselVisitDto(1, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.Create(createDto, It.IsAny<UserId>()))
            .ReturnsAsync(createdVisit);

        // Act
        var result = await _controller.Create(createDto);

        // Assert
        var createdResult = Assert.IsType<CreatedAtActionResult>(result.Result);
        _mockService.Verify(s => s.Create(createDto, It.IsAny<UserId>()), Times.Once);
    }

    #endregion

    #region Update Tests

    [Fact]
    public async Task Update_ReturnsOkWithUpdatedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var updateDto = new UpdateVesselVisitDto(
            DateTimeOffset.UtcNow.AddDays(2),
            DateTimeOffset.UtcNow.AddDays(3));
        var updatedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.Update(vesselVisitId, updateDto, It.IsAny<UserId>()))
            .ReturnsAsync(updatedVisit);

        // Act
        var result = await _controller.Update(vesselVisitId, updateDto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returnedVisit = Assert.IsType<VesselVisitDto>(okResult.Value);
        Assert.Equal(vesselVisitId, returnedVisit.Id);
        _mockService.Verify(s => s.Update(vesselVisitId, updateDto, It.IsAny<UserId>()), Times.Once);
    }

    #endregion

    #region Submit Tests

    [Fact]
    public async Task Submit_ReturnsOkWithSubmittedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var submittedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.Submitted, 123);
        _mockService.Setup(s => s.Submit(vesselVisitId, It.IsAny<UserId>()))
            .ReturnsAsync(submittedVisit);

        // Act
        var result = await _controller.Submit(vesselVisitId);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returnedVisit = Assert.IsType<VesselVisitDto>(okResult.Value);
        Assert.Equal(vesselVisitId, returnedVisit.Id);
        Assert.Equal(VesselVisitStatus.Submitted, returnedVisit.Status);
        _mockService.Verify(s => s.Submit(vesselVisitId, It.IsAny<UserId>()), Times.Once);
    }

    #endregion

    #region Approve Tests

    [Fact]
    public async Task Approve_ReturnsOkWithApprovedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var approveDto = new ApproveVesselVisitDto { DockId = 10 };
        var approvedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.Approved, 123, 10);
        _mockService.Setup(s => s.Approve(vesselVisitId, approveDto, It.IsAny<UserId>()))
            .ReturnsAsync(approvedVisit);

        // Act
        var result = await _controller.Approve(vesselVisitId, approveDto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returnedVisit = Assert.IsType<VesselVisitDto>(okResult.Value);
        Assert.Equal(vesselVisitId, returnedVisit.Id);
        Assert.Equal(VesselVisitStatus.Approved, returnedVisit.Status);
        Assert.Equal(10, returnedVisit.AssignedDockId);
        _mockService.Verify(s => s.Approve(vesselVisitId, approveDto, It.IsAny<UserId>()), Times.Once);
    }

    #endregion

    #region Reject Tests

    [Fact]
    public async Task Reject_ReturnsOkWithRejectedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var rejectDto = new RejectVesselVisitDto 
        { 
            RejectionReason = "Incomplete documentation provided" 
        };
        var rejectedVisit = CreateVesselVisitDto(
            vesselVisitId, 
            "IMO 9074729", 
            VesselVisitStatus.Rejected, 
            123, 
            null, 
            "Incomplete documentation provided");
        _mockService.Setup(s => s.Reject(vesselVisitId, rejectDto, It.IsAny<UserId>()))
            .ReturnsAsync(rejectedVisit);

        // Act
        var result = await _controller.Reject(vesselVisitId, rejectDto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returnedVisit = Assert.IsType<VesselVisitDto>(okResult.Value);
        Assert.Equal(vesselVisitId, returnedVisit.Id);
        Assert.Equal(VesselVisitStatus.Rejected, returnedVisit.Status);
        Assert.Equal("Incomplete documentation provided", returnedVisit.RejectionReason);
        _mockService.Verify(s => s.Reject(vesselVisitId, rejectDto, It.IsAny<UserId>()), Times.Once);
    }

    #endregion

    #region GetDecisionLog Tests

    [Fact]
    public async Task GetDecisionLog_ReturnsOkWithDecisionLog()
    {
        // Arrange
        var vesselVisitId = 1;
        var expectedDecisions = new List<VesselVisitDecisionDto>
        {
            new VesselVisitDecisionDto(1, DecisionType.Approved, 456, 10, null, DateTime.UtcNow),
            new VesselVisitDecisionDto(2, DecisionType.Rejected, 789, null, "Missing permits", DateTime.UtcNow.AddHours(-1))
        };
        _mockService.Setup(s => s.GetDecisionLog(vesselVisitId))
            .ReturnsAsync(expectedDecisions);

        // Act
        var result = await _controller.GetDecisionLog(vesselVisitId);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualDecisions = Assert.IsType<List<VesselVisitDecisionDto>>(okResult.Value);
        Assert.Equal(2, actualDecisions.Count);
        _mockService.Verify(s => s.GetDecisionLog(vesselVisitId), Times.Once);
    }

    [Fact]
    public async Task GetDecisionLog_WhenNoDecisions_ReturnsOkWithEmptyList()
    {
        // Arrange
        var vesselVisitId = 1;
        _mockService.Setup(s => s.GetDecisionLog(vesselVisitId))
            .ReturnsAsync(new List<VesselVisitDecisionDto>());

        // Act
        var result = await _controller.GetDecisionLog(vesselVisitId);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualDecisions = Assert.IsType<List<VesselVisitDecisionDto>>(okResult.Value);
        Assert.Empty(actualDecisions);
    }

    #endregion

    #region AddCargoManifest Tests

    [Fact]
    public async Task AddCargoManifest_ReturnsOkWithUpdatedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var containers = new List<CreateContainerDto>
        {
            new CreateContainerDto("MSKU3881445", "Refrigerated fruit", CargoType.Reefer, 5, 8, 3)
        };
        var manifestDto = new CreateCargoManifestDto(ManifestType.Loading, containers);
        var updatedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.AddCargoManifest(vesselVisitId, manifestDto, It.IsAny<UserId>()))
            .ReturnsAsync(updatedVisit);

        // Act
        var result = await _controller.AddCargoManifest(vesselVisitId, manifestDto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returnedVisit = Assert.IsType<VesselVisitDto>(okResult.Value);
        Assert.Equal(vesselVisitId, returnedVisit.Id);
        _mockService.Verify(s => s.AddCargoManifest(vesselVisitId, manifestDto, It.IsAny<UserId>()), Times.Once);
    }

    [Fact]
    public async Task AddCargoManifest_WithUnloadingManifest_ReturnsOkWithUpdatedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var containers = new List<CreateContainerDto>
        {
            new CreateContainerDto("CMAU1234567", "Electronics", CargoType.Electronics, 6, 12, 2)
        };
        var manifestDto = new CreateCargoManifestDto(ManifestType.Unloading, containers);
        var updatedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.AddCargoManifest(vesselVisitId, manifestDto, It.IsAny<UserId>()))
            .ReturnsAsync(updatedVisit);

        // Act
        var result = await _controller.AddCargoManifest(vesselVisitId, manifestDto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        _mockService.Verify(s => s.AddCargoManifest(vesselVisitId, manifestDto, It.IsAny<UserId>()), Times.Once);
    }

    #endregion

    #region RemoveCargoManifest Tests

    [Fact]
    public async Task RemoveCargoManifest_ReturnsOkWithUpdatedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var manifestType = ManifestType.Loading;
        var updatedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.RemoveCargoManifest(vesselVisitId, manifestType, It.IsAny<UserId>()))
            .ReturnsAsync(updatedVisit);

        // Act
        var result = await _controller.RemoveCargoManifest(vesselVisitId, manifestType);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returnedVisit = Assert.IsType<VesselVisitDto>(okResult.Value);
        Assert.Equal(vesselVisitId, returnedVisit.Id);
        _mockService.Verify(s => s.RemoveCargoManifest(vesselVisitId, manifestType, It.IsAny<UserId>()), Times.Once);
    }

    [Fact]
    public async Task RemoveCargoManifest_WithUnloadingType_ReturnsOkWithUpdatedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var manifestType = ManifestType.Unloading;
        var updatedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.RemoveCargoManifest(vesselVisitId, manifestType, It.IsAny<UserId>()))
            .ReturnsAsync(updatedVisit);

        // Act
        var result = await _controller.RemoveCargoManifest(vesselVisitId, manifestType);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        _mockService.Verify(s => s.RemoveCargoManifest(vesselVisitId, manifestType, It.IsAny<UserId>()), Times.Once);
    }

    #endregion

    #region AddCrewMembers Tests

    [Fact]
    public async Task AddCrewMembers_ReturnsOkWithUpdatedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var crewMembers = new List<CreateCrewMemberDto>
        {
            new CreateCrewMemberDto("John Smith", "PT123456", "PT"),
            new CreateCrewMemberDto("Maria Garcia", "ES789012", "ES")
        };
        var updatedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.AddCrewMembers(vesselVisitId, crewMembers, It.IsAny<UserId>()))
            .ReturnsAsync(updatedVisit);

        // Act
        var result = await _controller.AddCrewMembers(vesselVisitId, crewMembers);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returnedVisit = Assert.IsType<VesselVisitDto>(okResult.Value);
        Assert.Equal(vesselVisitId, returnedVisit.Id);
        _mockService.Verify(s => s.AddCrewMembers(vesselVisitId, crewMembers, It.IsAny<UserId>()), Times.Once);
    }

    [Fact]
    public async Task AddCrewMembers_WithSingleCrewMember_ReturnsOkWithUpdatedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var crewMembers = new List<CreateCrewMemberDto>
        {
            new CreateCrewMemberDto("John Smith", "PT123456", "PT")
        };
        var updatedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.AddCrewMembers(vesselVisitId, crewMembers, It.IsAny<UserId>()))
            .ReturnsAsync(updatedVisit);

        // Act
        var result = await _controller.AddCrewMembers(vesselVisitId, crewMembers);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        _mockService.Verify(s => s.AddCrewMembers(vesselVisitId, crewMembers, It.IsAny<UserId>()), Times.Once);
    }

    [Fact]
    public async Task AddCrewMembers_WithEmptyList_ReturnsOkWithUpdatedVesselVisit()
    {
        // Arrange
        var vesselVisitId = 1;
        var crewMembers = new List<CreateCrewMemberDto>();
        var updatedVisit = CreateVesselVisitDto(vesselVisitId, "IMO 9074729", VesselVisitStatus.InProgress, 123);
        _mockService.Setup(s => s.AddCrewMembers(vesselVisitId, crewMembers, It.IsAny<UserId>()))
            .ReturnsAsync(updatedVisit);

        // Act
        var result = await _controller.AddCrewMembers(vesselVisitId, crewMembers);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        _mockService.Verify(s => s.AddCrewMembers(vesselVisitId, crewMembers, It.IsAny<UserId>()), Times.Once);
    }

    #endregion

    #region Helper Methods

    private static VesselVisitDto CreateVesselVisitDto(
        int id, 
        string imoNumber, 
        VesselVisitStatus status, 
        int createdBy = 123,
        int? assignedDockId = null,
        string? rejectionReason = null)
    {
        return new VesselVisitDto(
            Id: id,
            ImoNumber: imoNumber,
            EstimatedArrival: DateTimeOffset.UtcNow.AddDays(1),
            EstimatedDeparture: DateTimeOffset.UtcNow.AddDays(2),
            Status: status,
            OperationalStatus: status == VesselVisitStatus.Approved ? Domain.VesselVisit.OperationalStatus.Waiting : null,
            AssignedDockId: assignedDockId,
            RejectionReason: rejectionReason,
            CrewMembers: new List<CrewMemberDto>(),
            CargoManifests: new List<CargoManifestDto>(),
            DecisionLog: new List<VesselVisitDecisionDto>(),
            CreatedBy: createdBy,
            CreatedAt: DateTime.UtcNow,
            UpdatedAt: DateTime.UtcNow
        );
    }

    #endregion
}
