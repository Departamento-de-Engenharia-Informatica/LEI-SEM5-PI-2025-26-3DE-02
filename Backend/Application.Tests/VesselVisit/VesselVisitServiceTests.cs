using Application.VesselVisit;
using Application.VesselVisit.Dtos;
using Domain.Auth;
using Domain.Common;
using Domain.Dock;
using Domain.ShippingAgent;
using Domain.Shared;
using Domain.Staff;
using Domain.Vessel;
using Domain.VesselVisit;
using Moq;
using DockEntity = Domain.Dock.Dock;

namespace Application.Tests.VesselVisit;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = classe VesselVisitService
/// Black-box functional tests with SUT = Classe
/// </summary>
[Trait("SUT", "Classe")]
public class VesselVisitServiceTests
{
    private readonly Mock<IVesselVisitRepository> _vesselVisitRepositoryMock;
    private readonly Mock<IVesselRecordRepository> _vesselRecordRepositoryMock;
    private readonly Mock<IStaffMemberRepository> _staffMemberRepositoryMock;
    private readonly Mock<IDocksRepository> _docksRepositoryMock;
    private readonly Mock<IRepresentativeRepository> _representativeRepositoryMock;
    private readonly Mock<IUserRepository> _userRepositoryMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly VesselVisitService _service;
    private readonly UserId _testUserId;
    private readonly Role _testUserRole;

    public VesselVisitServiceTests()
    {
        _vesselVisitRepositoryMock = new Mock<IVesselVisitRepository>();
        _vesselRecordRepositoryMock = new Mock<IVesselRecordRepository>();
        _staffMemberRepositoryMock = new Mock<IStaffMemberRepository>();
        _docksRepositoryMock = new Mock<IDocksRepository>();
        _representativeRepositoryMock = new Mock<IRepresentativeRepository>();
        _userRepositoryMock = new Mock<IUserRepository>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _testUserId = new UserId(Guid.NewGuid());
        _testUserRole = Role.Administrator;

        // Set up default user mock to return a user with ShippingAgent role
        var testUser = new User(_testUserId, "test@example.com", "Test User", Role.ShippingAgent);
        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(_testUserId))
            .ReturnsAsync(testUser);

        // Set up default representative mock for the test user (linked by UserId)
        var testRepresentative = CreateValidRepresentative();
        _representativeRepositoryMock
            .Setup(x => x.GetByUserIdAsync(_testUserId))
            .ReturnsAsync(testRepresentative);
        
        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(testRepresentative);

        _service = new VesselVisitService(
            _vesselVisitRepositoryMock.Object,
            _vesselRecordRepositoryMock.Object,
            _staffMemberRepositoryMock.Object,
            _docksRepositoryMock.Object,
            _representativeRepositoryMock.Object,
            _userRepositoryMock.Object,
            _unitOfWorkMock.Object);
    }

    #region GetAll Tests

    [Fact]
    public async Task GetAll_ShouldReturnAllVesselVisits()
    {
        // Arrange
        var vesselVisits = new List<Domain.VesselVisit.VesselVisit>
        {
            CreateValidVesselVisit(1),
            CreateValidVesselVisit(2)
        };

        _vesselVisitRepositoryMock
            .Setup(x => x.GetAllAsync())
            .ReturnsAsync(vesselVisits);

        // Act
        var result = await _service.GetAll(_testUserId, _testUserRole);

        // Assert
        Assert.Equal(2, result.Count);
        _vesselVisitRepositoryMock.Verify(x => x.GetAllAsync(), Times.Once);
    }

    [Fact]
    public async Task GetAll_WithNoVesselVisits_ShouldReturnEmptyList()
    {
        // Arrange
        _vesselVisitRepositoryMock
            .Setup(x => x.GetAllAsync())
            .ReturnsAsync(new List<Domain.VesselVisit.VesselVisit>());

        // Act
        var result = await _service.GetAll(_testUserId, _testUserRole);

        // Assert
        Assert.Empty(result);
    }

    #endregion

    #region GetById Tests

    [Fact]
    public async Task GetById_WithExistingId_ShouldReturnVesselVisit()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        // Act
        var result = await _service.GetById(1, _testUserId, _testUserRole);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(1, result.Id);
    }

    [Fact]
    public async Task GetById_WithNonExistingId_ShouldThrowNotFoundException()
    {
        // Arrange
        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync((Domain.VesselVisit.VesselVisit?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.GetById(999, _testUserId, _testUserRole));
        Assert.Contains("Vessel visit with ID 999 not found", exception.Message);
    }

    #endregion

    #region GetByImoNumber Tests

    [Fact]
    public async Task GetByImoNumber_ShouldReturnMatchingVesselVisits()
    {
        // Arrange
        var imoNumber = "IMO 9074729";
        var vesselVisits = new List<Domain.VesselVisit.VesselVisit>
        {
            CreateValidVesselVisit(1, imoNumber),
            CreateValidVesselVisit(2, imoNumber)
        };

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByImoNumberAsync(imoNumber))
            .ReturnsAsync(vesselVisits);

        // Act
        var result = await _service.GetByImoNumber(imoNumber, _testUserId, _testUserRole);

        // Assert
        Assert.Equal(2, result.Count);
        Assert.All(result, vv => Assert.Equal(imoNumber, vv.ImoNumber));
    }

    #endregion

    #region GetByStatus Tests

    [Fact]
    public async Task GetByStatus_ShouldReturnVesselVisitsWithMatchingStatus()
    {
        // Arrange
        var vesselVisits = new List<Domain.VesselVisit.VesselVisit>
        {
            CreateValidVesselVisit(1)
        };
        vesselVisits[0].Submit();

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByStatusAsync(VesselVisitStatus.Submitted))
            .ReturnsAsync(vesselVisits);

        // Act
        var result = await _service.GetByStatus(VesselVisitStatus.Submitted, _testUserId, _testUserRole);

        // Assert
        Assert.Single(result);
        Assert.All(result, vv => Assert.Equal(VesselVisitStatus.Submitted, vv.Status));
    }

    #endregion

    #region GetByTime Tests

    [Fact]
    public async Task GetByTime_ShouldReturnVesselVisitsInTimeRange()
    {
        // Arrange
        var from = DateTime.UtcNow;
        var to = DateTime.UtcNow.AddDays(7);
        var vesselVisits = new List<Domain.VesselVisit.VesselVisit>
        {
            CreateValidVesselVisit(1)
        };

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByTimeAsync(from, to))
            .ReturnsAsync(vesselVisits);

        // Act
        var result = await _service.GetByTime(from, to, _testUserId, _testUserRole);

        // Assert
        Assert.Single(result);
    }

    #endregion

    #region Create Tests

    [Fact]
    public async Task Create_WithValidData_ShouldCreateVesselVisit()
    {
        // Arrange
        var dto = CreateValidCreateDto();
        var representative = CreateValidRepresentative();
        var vessel = CreateValidVessel();
        var vesselVisit = CreateValidVesselVisit(1);

        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(representative);

        _vesselRecordRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync(vessel);

        _vesselVisitRepositoryMock
            .Setup(x => x.AddAsync(It.IsAny<Domain.VesselVisit.VesselVisit>()))
            .ReturnsAsync(vesselVisit);

        // Act
        var result = await _service.Create(dto, _testUserId);

        // Assert
        Assert.NotNull(result);
        _unitOfWorkMock.Verify(x => x.CommitAsync(), Times.Once);
        _vesselVisitRepositoryMock.Verify(x => x.AddAsync(It.IsAny<Domain.VesselVisit.VesselVisit>()), Times.Once);
    }

    [Fact]
    public async Task Create_WithInvalidDates_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(2),
            DateTimeOffset.UtcNow.AddDays(1), // Departure before arrival
            null,
            null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<ArgumentException>(() => _service.Create(dto, _testUserId));
        Assert.Contains("Estimated departure must be after estimated arrival", exception.Message);
    }

    [Fact]
    public async Task Create_WithNonExistingRepresentative_ShouldThrowNotFoundException()
    {
        // Arrange
        var dto = CreateValidCreateDto();

        _representativeRepositoryMock
            .Setup(x => x.GetByUserIdAsync(_testUserId))
            .ReturnsAsync((Representative?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<BadRequestHttpException>(() => _service.Create(dto, _testUserId));
        Assert.Contains("User is not associated with a representative profile", exception.Message);
    }

    [Fact]
    public async Task Create_WithInactiveRepresentative_ShouldThrowBadRequestException()
    {
        // Arrange
        var dto = CreateValidCreateDto();
        var representative = CreateValidRepresentative();
        representative.Deactivate();

        _representativeRepositoryMock
            .Setup(x => x.GetByUserIdAsync(_testUserId))
            .ReturnsAsync(representative);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<BadRequestHttpException>(() => _service.Create(dto, _testUserId));
        Assert.Contains("inactive", exception.Message);
    }

    [Fact]
    public async Task Create_WithNonExistingVessel_ShouldThrowNotFoundException()
    {
        // Arrange
        var dto = CreateValidCreateDto();
        var representative = CreateValidRepresentative();

        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(representative);

        _vesselRecordRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync((VesselRecord?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.Create(dto, _testUserId));
        Assert.Contains("Vessel with IMO", exception.Message);
        Assert.Contains("not found", exception.Message);
    }

    [Fact]
    public async Task Create_WithCargoManifests_ShouldCreateVesselVisitWithManifests()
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
        var dto = new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2),
            manifests,
            null);

        var representative = CreateValidRepresentative();
        var vessel = CreateValidVessel();
        var vesselVisit = CreateValidVesselVisit(1);

        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(representative);

        _vesselRecordRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync(vessel);

        _vesselVisitRepositoryMock
            .Setup(x => x.AddAsync(It.IsAny<Domain.VesselVisit.VesselVisit>()))
            .ReturnsAsync(vesselVisit);

        // Act
        var result = await _service.Create(dto, _testUserId);

        // Assert
        Assert.NotNull(result);
        _vesselVisitRepositoryMock.Verify(x => x.AddAsync(It.IsAny<Domain.VesselVisit.VesselVisit>()), Times.Once);
    }

    [Fact]
    public async Task Create_WithCrewMembers_ShouldCreateVesselVisitWithCrew()
    {
        // Arrange
        var crewMembers = new List<CreateCrewMemberDto>
        {
            new CreateCrewMemberDto("John Smith", "PT123456", "PT")
        };
        var dto = new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2),
            null,
            crewMembers);

        var representative = CreateValidRepresentative();
        var vessel = CreateValidVessel();
        var vesselVisit = CreateValidVesselVisit(1);

        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(representative);

        _vesselRecordRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync(vessel);

        _vesselVisitRepositoryMock
            .Setup(x => x.AddAsync(It.IsAny<Domain.VesselVisit.VesselVisit>()))
            .ReturnsAsync(vesselVisit);

        // Act
        var result = await _service.Create(dto, _testUserId);

        // Assert
        Assert.NotNull(result);
    }

    #endregion

    #region Update Tests

    [Fact]
    public async Task Update_WithValidData_ShouldUpdateVesselVisit()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        var dto = new UpdateVesselVisitDto(
            DateTimeOffset.UtcNow.AddDays(3),
            DateTimeOffset.UtcNow.AddDays(4));
        
        var representative = CreateValidRepresentative();

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _representativeRepositoryMock
            .Setup(x => x.GetByUserIdAsync(_testUserId))
            .ReturnsAsync(representative);
        
        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(representative);

        // Act
        var result = await _service.Update(1, dto, _testUserId);

        // Assert
        Assert.NotNull(result);
        _unitOfWorkMock.Verify(x => x.CommitAsync(), Times.Once);
    }

    [Fact]
    public async Task Update_WithNonExistingId_ShouldThrowNotFoundException()
    {
        // Arrange
        var dto = new UpdateVesselVisitDto(
            DateTimeOffset.UtcNow.AddDays(3),
            DateTimeOffset.UtcNow.AddDays(4));

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync((Domain.VesselVisit.VesselVisit?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.Update(999, dto, _testUserId));
        Assert.Contains("Vessel visit with ID 999 not found", exception.Message);
    }

    [Fact]
    public async Task Update_WithInvalidDates_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new UpdateVesselVisitDto(
            DateTimeOffset.UtcNow.AddDays(2),
            DateTimeOffset.UtcNow.AddDays(1)); // Departure before arrival

        // Act & Assert
        await Assert.ThrowsAsync<ArgumentException>(() => _service.Update(1, dto, _testUserId));
    }

    #endregion

    #region Submit Tests

    [Fact]
    public async Task Submit_WithValidVesselVisit_ShouldSubmitVesselVisit()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        var representative = CreateValidRepresentative();

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _representativeRepositoryMock
            .Setup(x => x.GetByUserIdAsync(_testUserId))
            .ReturnsAsync(representative);
        
        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(representative);

        // Act
        var result = await _service.Submit(1, _testUserId);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(VesselVisitStatus.Submitted, result.Status);
        _unitOfWorkMock.Verify(x => x.CommitAsync(), Times.Once);
    }

    [Fact]
    public async Task Submit_WithNonExistingId_ShouldThrowNotFoundException()
    {
        // Arrange
        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync((Domain.VesselVisit.VesselVisit?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.Submit(999, _testUserId));
        Assert.Contains("Vessel visit with ID 999 not found", exception.Message);
    }

    [Fact]
    public async Task Submit_WithHazmatCargoButNoCrew_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(
            new ContainerID("HAZT1234567"),
            "Hazardous chemicals",
            CargoType.Hazmat,
            5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);
        
        var representative = CreateValidRepresentative();

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _representativeRepositoryMock
            .Setup(x => x.GetByUserIdAsync(_testUserId))
            .ReturnsAsync(representative);
        
        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(representative);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() => _service.Submit(1, _testUserId));
        Assert.Contains("Crew information is required", exception.Message);
    }

    #endregion

    #region Approve Tests

    [Fact]
    public async Task Approve_WithValidData_ShouldApproveVesselVisit()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        vesselVisit.Submit();
        var dto = new ApproveVesselVisitDto { DockId = 1 };
        var officer = CreateValidOfficer();
        var dock = CreateValidDock();
        
        // Set up user as PortAuthorityOfficer
        var testUser = new User(_testUserId, "officer@port.com", "Test Officer", Role.PortAuthorityOfficer);
        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(_testUserId))
            .ReturnsAsync(testUser);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _staffMemberRepositoryMock
            .Setup(x => x.FindByEmailAsync(It.IsAny<Email>()))
            .ReturnsAsync(officer);

        _docksRepositoryMock
            .Setup(x => x.GetDockById(It.IsAny<int>()))
            .ReturnsAsync(dock);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetAllAsync())
            .ReturnsAsync(new List<Domain.VesselVisit.VesselVisit>());

        // Act
        var result = await _service.Approve(1, dto, _testUserId);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(VesselVisitStatus.Approved, result.Status);
        _unitOfWorkMock.Verify(x => x.CommitAsync(), Times.Once);
    }

    [Fact]
    public async Task Approve_WithNonExistingVesselVisit_ShouldThrowNotFoundException()
    {
        // Arrange
        var dto = new ApproveVesselVisitDto { DockId = 1 };

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync((Domain.VesselVisit.VesselVisit?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.Approve(999, dto, _testUserId));
        Assert.Contains("Vessel visit with ID 999 not found", exception.Message);
    }

    [Fact]
    public async Task Approve_WithInvalidDockId_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new ApproveVesselVisitDto { DockId = 0 };

        // Act & Assert
        await Assert.ThrowsAsync<ArgumentException>(() => _service.Approve(1, dto, _testUserId));
    }

    [Fact]
    public async Task Approve_WithNonExistingOfficer_ShouldThrowNotFoundException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        vesselVisit.Submit();
        var dto = new ApproveVesselVisitDto { DockId = 1 };
        
        // Set up user as PortAuthorityOfficer
        var testUser = new User(_testUserId, "officer@port.com", "Test Officer", Role.PortAuthorityOfficer);
        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(_testUserId))
            .ReturnsAsync(testUser);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _staffMemberRepositoryMock
            .Setup(x => x.FindByEmailAsync(It.IsAny<Email>()))
            .ReturnsAsync((StaffMember?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<ForbiddenException>(() => _service.Approve(1, dto, _testUserId));
        Assert.Contains("User is not associated with a staff member profile", exception.Message);
    }

    [Fact]
    public async Task Approve_WithInactiveOfficer_ShouldThrowBadRequestException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        vesselVisit.Submit();
        var dto = new ApproveVesselVisitDto { DockId = 1 };
        var officer = CreateValidOfficer();
        officer.Deactivate();
        
        // Set up user as PortAuthorityOfficer
        var testUser = new User(_testUserId, "officer@port.com", "Test Officer", Role.PortAuthorityOfficer);
        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(_testUserId))
            .ReturnsAsync(testUser);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _staffMemberRepositoryMock
            .Setup(x => x.FindByEmailAsync(It.IsAny<Email>()))
            .ReturnsAsync(officer);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<BadRequestHttpException>(() => _service.Approve(1, dto, _testUserId));
        Assert.Contains("inactive", exception.Message);
    }

    [Fact]
    public async Task Approve_WithNonPortAuthorityOfficer_ShouldThrowBadRequestException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        vesselVisit.Submit();
        var dto = new ApproveVesselVisitDto { DockId = 1 };
        var officer = CreateStaffMemberWithoutPAOQualification();
        
        // Set up user as PortAuthorityOfficer (role doesn't prevent access, qualifications do)
        var testUser = new User(_testUserId, "staff@port.com", "Test Staff", Role.PortAuthorityOfficer);
        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(_testUserId))
            .ReturnsAsync(testUser);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _staffMemberRepositoryMock
            .Setup(x => x.FindByEmailAsync(It.IsAny<Email>()))
            .ReturnsAsync(officer);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<ForbiddenException>(() => _service.Approve(1, dto, _testUserId));
        Assert.Contains("not authorized", exception.Message);
    }

    [Fact]
    public async Task Approve_WithNonExistingDock_ShouldThrowNotFoundException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        vesselVisit.Submit();
        var dto = new ApproveVesselVisitDto { DockId = 999 };
        var officer = CreateValidOfficer();
        
        // Set up user as PortAuthorityOfficer
        var testUser = new User(_testUserId, "officer@port.com", "Test Officer", Role.PortAuthorityOfficer);
        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(_testUserId))
            .ReturnsAsync(testUser);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _staffMemberRepositoryMock
            .Setup(x => x.FindByEmailAsync(It.IsAny<Email>()))
            .ReturnsAsync(officer);

        _docksRepositoryMock
            .Setup(x => x.GetDockById(It.IsAny<int>()))
            .ReturnsAsync((DockEntity?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.Approve(1, dto, _testUserId));
        Assert.Contains("Dock with ID 999 not found", exception.Message);
    }

    [Fact]
    public async Task Approve_WithConflictingDockReservation_ShouldThrowConflictException()
    {
        // Arrange
        var vesselVisit1 = CreateValidVesselVisit(1);
        vesselVisit1.Submit();

        var vesselVisit2 = CreateValidVesselVisit(2);
        vesselVisit2.Submit();
        vesselVisit2.Approve(1, 1);

        var dto = new ApproveVesselVisitDto { DockId = 1 };
        var officer = CreateValidOfficer();
        var dock = CreateValidDock();
        
        // Set up user as PortAuthorityOfficer
        var testUser = new User(_testUserId, "officer@port.com", "Test Officer", Role.PortAuthorityOfficer);
        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(_testUserId))
            .ReturnsAsync(testUser);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit1);

        _staffMemberRepositoryMock
            .Setup(x => x.FindByEmailAsync(It.IsAny<Email>()))
            .ReturnsAsync(officer);

        _docksRepositoryMock
            .Setup(x => x.GetDockById(It.IsAny<int>()))
            .ReturnsAsync(dock);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetAllAsync())
            .ReturnsAsync(new List<Domain.VesselVisit.VesselVisit> { vesselVisit2 });

        // Act & Assert
        var exception = await Assert.ThrowsAsync<ConflictHttpException>(() => _service.Approve(1, dto, _testUserId));
        Assert.Contains("Dock 1 is not available", exception.Message);
    }

    #endregion

    #region Reject Tests

    [Fact]
    public async Task Reject_WithValidData_ShouldRejectVesselVisit()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        vesselVisit.Submit();
        var dto = new RejectVesselVisitDto 
        { 
            RejectionReason = "Incomplete documentation provided by the agent" 
        };
        var officer = CreateValidOfficer();
        
        // Set up user as PortAuthorityOfficer
        var testUser = new User(_testUserId, "officer@port.com", "Test Officer", Role.PortAuthorityOfficer);
        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(_testUserId))
            .ReturnsAsync(testUser);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _staffMemberRepositoryMock
            .Setup(x => x.FindByEmailAsync(It.IsAny<Email>()))
            .ReturnsAsync(officer);

        // Act
        var result = await _service.Reject(1, dto, _testUserId);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(VesselVisitStatus.Rejected, result.Status);
        Assert.Equal(dto.RejectionReason, result.RejectionReason);
        _unitOfWorkMock.Verify(x => x.CommitAsync(), Times.Once);
    }

    [Fact]
    public async Task Reject_WithNonExistingVesselVisit_ShouldThrowNotFoundException()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            RejectionReason = "Incomplete documentation" 
        };

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync((Domain.VesselVisit.VesselVisit?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.Reject(999, dto, _testUserId));
        Assert.Contains("Vessel visit with ID 999 not found", exception.Message);
    }

    [Fact]
    public async Task Reject_WithNullRejectionReason_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            RejectionReason = null! 
        };

        // Act & Assert
        await Assert.ThrowsAsync<ArgumentException>(() => _service.Reject(1, dto, _testUserId));
    }

    [Fact]
    public async Task Reject_WithShortRejectionReason_ShouldThrowArgumentException()
    {
        // Arrange
        var dto = new RejectVesselVisitDto 
        { 
            RejectionReason = "Short" 
        };

        // Act & Assert
        await Assert.ThrowsAsync<ArgumentException>(() => _service.Reject(1, dto, _testUserId));
    }

    [Fact]
    public async Task Reject_WithNonExistingOfficer_ShouldThrowForbiddenException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        vesselVisit.Submit();
        var dto = new RejectVesselVisitDto 
        { 
            RejectionReason = "Incomplete documentation provided" 
        };

        // Set up user repository to return null (user not found)
        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(_testUserId))
            .ReturnsAsync((User?)null);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<ForbiddenException>(() => _service.Reject(1, dto, _testUserId));
        Assert.Contains("User not found", exception.Message);
    }

    #endregion

    #region GetDecisionLog Tests

    [Fact]
    public async Task GetDecisionLog_WithExistingVesselVisit_ShouldReturnDecisionLog()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        vesselVisit.Submit();
        vesselVisit.Approve(1, 1);

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        // Act
        var result = await _service.GetDecisionLog(1);

        // Assert
        Assert.NotNull(result);
        Assert.Single(result);
    }

    [Fact]
    public async Task GetDecisionLog_WithNonExistingVesselVisit_ShouldThrowNotFoundException()
    {
        // Arrange
        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync((Domain.VesselVisit.VesselVisit?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.GetDecisionLog(999));
        Assert.Contains("Vessel visit with ID 999 not found", exception.Message);
    }

    #endregion

    #region AddCargoManifest Tests

    [Fact]
    public async Task AddCargoManifest_WithValidData_ShouldAddManifest()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        var dto = new CreateCargoManifestDto(
            ManifestType.Loading,
            new List<CreateContainerDto>
            {
                new CreateContainerDto("MSKU3881445", "Electronics", CargoType.Electronics, 5, 8, 3)
            });
        
        var representative = CreateValidRepresentative();

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _representativeRepositoryMock
            .Setup(x => x.GetByUserIdAsync(_testUserId))
            .ReturnsAsync(representative);
        
        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(representative);

        // Act
        var result = await _service.AddCargoManifest(1, dto, _testUserId);

        // Assert
        Assert.NotNull(result);
        _unitOfWorkMock.Verify(x => x.CommitAsync(), Times.Once);
    }

    [Fact]
    public async Task AddCargoManifest_WithNonExistingVesselVisit_ShouldThrowNotFoundException()
    {
        // Arrange
        var dto = new CreateCargoManifestDto(
            ManifestType.Loading,
            new List<CreateContainerDto>
            {
                new CreateContainerDto("MSKU3881445", "Electronics", CargoType.Electronics, 5, 8, 3)
            });

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync((Domain.VesselVisit.VesselVisit?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.AddCargoManifest(999, dto, _testUserId));
        Assert.Contains("Vessel visit with ID 999 not found", exception.Message);
    }

    #endregion

    #region RemoveCargoManifest Tests

    [Fact]
    public async Task RemoveCargoManifest_WithExistingManifest_ShouldRemoveManifest()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);
        
        var representative = CreateValidRepresentative();

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _representativeRepositoryMock
            .Setup(x => x.GetByUserIdAsync(_testUserId))
            .ReturnsAsync(representative);
        
        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(representative);

        // Act
        var result = await _service.RemoveCargoManifest(1, ManifestType.Loading, _testUserId);

        // Assert
        Assert.NotNull(result);
        _unitOfWorkMock.Verify(x => x.CommitAsync(), Times.Once);
    }

    [Fact]
    public async Task RemoveCargoManifest_WithNonExistingVesselVisit_ShouldThrowNotFoundException()
    {
        // Arrange
        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync((Domain.VesselVisit.VesselVisit?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => 
            _service.RemoveCargoManifest(999, ManifestType.Loading, _testUserId));
        Assert.Contains("Vessel visit with ID 999 not found", exception.Message);
    }

    #endregion

    #region AddCrewMembers Tests

    [Fact]
    public async Task AddCrewMembers_WithValidData_ShouldAddCrewMembers()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit(1);
        var crewMembers = new List<CreateCrewMemberDto>
        {
            new CreateCrewMemberDto("John Smith", "PT123456", "PT"),
            new CreateCrewMemberDto("Jane Doe", "ES789012", "ES")
        };
        
        var representative = CreateValidRepresentative();

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync(vesselVisit);

        _representativeRepositoryMock
            .Setup(x => x.GetByUserIdAsync(_testUserId))
            .ReturnsAsync(representative);
        
        _representativeRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<CitizenId>()))
            .ReturnsAsync(representative);

        // Act
        var result = await _service.AddCrewMembers(1, crewMembers, _testUserId);

        // Assert
        Assert.NotNull(result);
        _unitOfWorkMock.Verify(x => x.CommitAsync(), Times.Once);
    }

    [Fact]
    public async Task AddCrewMembers_WithNonExistingVesselVisit_ShouldThrowNotFoundException()
    {
        // Arrange
        var crewMembers = new List<CreateCrewMemberDto>
        {
            new CreateCrewMemberDto("John Smith", "PT123456", "PT")
        };

        _vesselVisitRepositoryMock
            .Setup(x => x.GetByIdAsync(It.IsAny<VesselVisitId>()))
            .ReturnsAsync((Domain.VesselVisit.VesselVisit?)null);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.AddCrewMembers(999, crewMembers, _testUserId));
        Assert.Contains("Vessel visit with ID 999 not found", exception.Message);
    }

    #endregion

    #region Helper Methods

    private Domain.VesselVisit.VesselVisit CreateValidVesselVisit(int id, string? imoNumber = null)
    {
        var vesselVisit = new Domain.VesselVisit.VesselVisit(
            imoNumber ?? "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2),
            123456789); // CreatedBy matches the representative's CitizenId

        // Use reflection to set the Id
        var idProperty = typeof(Domain.VesselVisit.VesselVisit).GetProperty("Id");
        idProperty?.SetValue(vesselVisit, new VesselVisitId(id));

        return vesselVisit;
    }

    private CreateVesselVisitDto CreateValidCreateDto()
    {
        return new CreateVesselVisitDto(
            "IMO 9074729",
            DateTimeOffset.UtcNow.AddDays(1),
            DateTimeOffset.UtcNow.AddDays(2),
            null,
            null);
    }

    private Representative CreateValidRepresentative()
    {
        // Using a valid Portuguese NIF: 123456789
        return new Representative(
            new CitizenId(123456789),
            "John Smith",
            "PT",
            new Email("john@example.com"),
            new Phone("+351912345678"),
            new OrganizationId("ORG001"), // Add organization ID
            _testUserId); // Link to the test user
    }

    private VesselRecord CreateValidVessel()
    {
        // Create a minimal VesselRecord - adjust based on actual constructor
        return new VesselRecord(
            new Imo("IMO 9074729"),
            "Test Vessel",
            new VesselTypeId(1),
            "Test Owner",
            "Test Operator",
            new VesselMeasurements(80000, 40000, 10));
    }

    private StaffMember CreateValidOfficer()
    {
        var daysOfWeek = new List<DayOfWeek> { DayOfWeek.Monday, DayOfWeek.Tuesday, DayOfWeek.Wednesday, DayOfWeek.Thursday, DayOfWeek.Friday };
        return new StaffMember(
            new StaffMemberId("1"),
            "Officer Name",
            new Email("officer@port.com"),
            new Phone("+351912345678"),
            new List<string> { "PAO" },
            new OperationalWindow(daysOfWeek, TimeSpan.FromHours(0), TimeSpan.FromHours(24)));
    }

    private StaffMember CreateStaffMemberWithoutPAOQualification()
    {
        var daysOfWeek = new List<DayOfWeek> { DayOfWeek.Monday, DayOfWeek.Tuesday, DayOfWeek.Wednesday, DayOfWeek.Thursday, DayOfWeek.Friday };
        return new StaffMember(
            new StaffMemberId("1"),
            "Staff Name",
            new Email("staff@port.com"),
            new Phone("+351912345678"),
            new List<string> { "OTHER" },
            new OperationalWindow(daysOfWeek, TimeSpan.FromHours(0), TimeSpan.FromHours(24)));
    }

    private DockEntity CreateValidDock()
    {
        return new DockEntity(
            "Dock 1",
            new DockLocation("Terminal 1", "Berth A", 41.14961, -8.61099, 0),
            100,
            50,
            15,
            2,
            new List<VesselType>());
    }

    #endregion
}
