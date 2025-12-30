using Application.Dock;
using Application.Dock.Dtos;
using Domain.Common;
using Domain.Dock;
using Domain.Vessel;
using Moq;

namespace Application.Tests.Dock;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = agregado e 2 ou + camadas
/// Black-box functional tests with SUT = Aggregate + Service + Repository layers
/// Uses Moq to mock dependencies and test layer interactions
/// </summary>
public class DockAggregateLayersTests
{
    private readonly Mock<IDocksRepository> _mockDocksRepository;
    private readonly Mock<IVesselTypeRepository> _mockVesselTypeRepository;
    private readonly DockService _service;

    public DockAggregateLayersTests()
    {
        _mockDocksRepository = new Mock<IDocksRepository>();
        _mockVesselTypeRepository = new Mock<IVesselTypeRepository>();
        _service = new DockService(_mockDocksRepository.Object, _mockVesselTypeRepository.Object);
    }

    #region Registration Tests

    [Fact]
    public async Task RegisterDock_ValidData_SavesAndCommits()
    {
        // Arrange
        var dto = new CreateDockDto
        {
            Name = "Test Dock 1",
            Terminal = "Terminal A",
            Berth = "Berth 1",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 25.0,
            MaxDraft = 12.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        };

        _mockDocksRepository.Setup(r => r.DockExists(It.IsAny<string>(), It.IsAny<DockLocation>()))
            .ReturnsAsync(false);
        _mockDocksRepository.Setup(r => r.RegisterDock(It.IsAny<Domain.Dock.Dock>()))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _service.RegisterDock(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(dto.Name, result.Name);
        Assert.Equal(dto.Length, result.Length);
        _mockDocksRepository.Verify(r => r.RegisterDock(It.IsAny<Domain.Dock.Dock>()), Times.Once);
    }

    [Fact]
    public async Task RegisterDock_DuplicateNameOrLocation_ThrowsConflictException()
    {
        // Arrange
        var dto = new CreateDockDto
        {
            Name = "Duplicate Dock",
            Terminal = "Terminal A",
            Berth = "Berth 1",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 25.0,
            MaxDraft = 12.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        };

        _mockDocksRepository.Setup(r => r.DockExists(It.IsAny<string>(), It.IsAny<DockLocation>()))
            .ReturnsAsync(true);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(() => _service.RegisterDock(dto));
        _mockDocksRepository.Verify(r => r.RegisterDock(It.IsAny<Domain.Dock.Dock>()), Times.Never);
    }

    [Fact]
    public async Task RegisterDock_WithVesselTypes_FetchesAndValidates()
    {
        // Arrange
        var vesselType = new VesselType(
            "Container Ship",
            "Standard container vessel",
            100,
            new VesselDimensions(10, 5, 2),
            new VesselMeasurements(100, 20, 9)
        );
        typeof(VesselType).GetProperty("Id")!.SetValue(vesselType, new VesselTypeId(1));

        var dto = new CreateDockDto
        {
            Name = "Test Dock with Vessels",
            Terminal = "Terminal A",
            Berth = "Berth 1",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 30.0,
            MaxDraft = 15.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int> { 1 }
        };

        _mockDocksRepository.Setup(r => r.DockExists(It.IsAny<string>(), It.IsAny<DockLocation>()))
            .ReturnsAsync(false);
        _mockVesselTypeRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync(vesselType);
        _mockDocksRepository.Setup(r => r.RegisterDock(It.IsAny<Domain.Dock.Dock>()))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _service.RegisterDock(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Single(result.AllowedVesselTypeIds);
        _mockVesselTypeRepository.Verify(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()), Times.Once);
        _mockDocksRepository.Verify(r => r.RegisterDock(It.IsAny<Domain.Dock.Dock>()), Times.Once);
    }

    #endregion

    #region Update Tests

    [Fact]
    public async Task UpdateDock_ValidData_UpdatesAndSaves()
    {
        // Arrange
        var existingDock = new Domain.Dock.Dock(
            "Original Dock",
            new DockLocation("Terminal A", "Berth 1", 0, 0, 0),
            100.0,
            20.0,
            10.0,
            2,
            new List<VesselType>()
        );

        var dto = new UpdateDockDto(
            Name: "Updated Dock",
            Terminal: "Terminal B",
            Berth: "Berth 2",
            Length: 180.0,
            Depth: 28.0,
            MaxDraft: 14.0,
            NumberOfSTSCranes: 4,
            X: 150.0,
            Y: 250.0,
            Z: 15.0,
            Rotation: 0.0,
            AllowedVesselTypeIds: new List<int>()
        );

        _mockDocksRepository.Setup(r => r.GetDockById(It.IsAny<int>()))
            .ReturnsAsync(existingDock);
        _mockDocksRepository.Setup(r => r.DockExists(It.IsAny<int>(), It.IsAny<string>(), It.IsAny<DockLocation>()))
            .ReturnsAsync(false);
        _mockDocksRepository.Setup(r => r.SaveChangesAsync())
            .Returns(Task.CompletedTask);

        // Act
        var result = await _service.UpdateDock(1, dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(dto.Name, result.Name);
        Assert.Equal(dto.Length, result.Length);
        _mockDocksRepository.Verify(r => r.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task UpdateDock_DockNotFound_ThrowsNotFoundException()
    {
        // Arrange
        var dto = new UpdateDockDto(
            Name: "Updated Dock",
            Terminal: "Terminal B",
            Berth: "Berth 2",
            Length: 180.0,
            Depth: 28.0,
            MaxDraft: 14.0,
            NumberOfSTSCranes: 4,
            X: 150.0,
            Y: 250.0,
            Z: 15.0,
            Rotation: 0.0,
            AllowedVesselTypeIds: new List<int>()
        );

        _mockDocksRepository.Setup(r => r.GetDockById(It.IsAny<int>()))
            .ReturnsAsync((Domain.Dock.Dock?)null);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.UpdateDock(999, dto));
        _mockDocksRepository.Verify(r => r.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task UpdateDock_DuplicateNameOrLocation_ThrowsConflictException()
    {
        // Arrange
        var existingDock = new Domain.Dock.Dock(
            "Original Dock",
            new DockLocation("Terminal A", "Berth 1", 0, 0, 0),
            100.0,
            20.0,
            10.0,
            2,
            new List<VesselType>()
        );

        var dto = new UpdateDockDto(
            Name: "Duplicate Dock",
            Terminal: "Terminal B",
            Berth: "Berth 2",
            Length: 180.0,
            Depth: 28.0,
            MaxDraft: 14.0,
            NumberOfSTSCranes: 4,
            X: 150.0,
            Y: 250.0,
            Z: 15.0,
            Rotation: 0.0,
            AllowedVesselTypeIds: new List<int>()
        );

        _mockDocksRepository.Setup(r => r.GetDockById(It.IsAny<int>()))
            .ReturnsAsync(existingDock);
        _mockDocksRepository.Setup(r => r.DockExists(It.IsAny<int>(), It.IsAny<string>(), It.IsAny<DockLocation>()))
            .ReturnsAsync(true);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(() => _service.UpdateDock(1, dto));
        _mockDocksRepository.Verify(r => r.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task UpdateDock_WithNonExistentVesselType_ThrowsNotFoundException()
    {
        // Arrange
        var existingDock = new Domain.Dock.Dock(
            "Original Dock",
            new DockLocation("Terminal A", "Berth 1", 0, 0, 0),
            100.0,
            20.0,
            10.0,
            2,
            new List<VesselType>()
        );

        var dto = new UpdateDockDto(
            Name: "Updated Dock",
            Terminal: "Terminal B",
            Berth: "Berth 2",
            Length: 180.0,
            Depth: 28.0,
            MaxDraft: 14.0,
            NumberOfSTSCranes: 4,
            X: 150.0,
            Y: 250.0,
            Z: 15.0,
            Rotation: 0.0,
            AllowedVesselTypeIds: new List<int> { 999 }
        );

        _mockDocksRepository.Setup(r => r.GetDockById(It.IsAny<int>()))
            .ReturnsAsync(existingDock);
        _mockDocksRepository.Setup(r => r.DockExists(It.IsAny<int>(), It.IsAny<string>(), It.IsAny<DockLocation>()))
            .ReturnsAsync(false);
        _mockVesselTypeRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync((VesselType?)null);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.UpdateDock(1, dto));
        _mockDocksRepository.Verify(r => r.SaveChangesAsync(), Times.Never);
    }

    #endregion

    #region Query Tests

    [Fact]
    public async Task GetDocks_ReturnsAllDocks()
    {
        // Arrange
        var docks = new List<Domain.Dock.Dock>
        {
            new Domain.Dock.Dock("Dock 1", new DockLocation("Terminal A", "Berth 1", 0, 0, 0), 100, 20, 10, 2, new List<VesselType>()),
            new Domain.Dock.Dock("Dock 2", new DockLocation("Terminal B", "Berth 1", 100, 0, 0), 120, 25, 12, 3, new List<VesselType>())
        };

        _mockDocksRepository.Setup(r => r.GetDocks())
            .ReturnsAsync(docks);

        // Act
        var result = await _service.GetDocks();

        // Assert
        Assert.NotNull(result);
        Assert.Equal(2, result.Count);
        _mockDocksRepository.Verify(r => r.GetDocks(), Times.Once);
    }

    [Fact]
    public async Task GetDockById_ExistingId_ReturnsDock()
    {
        // Arrange
        var dock = new Domain.Dock.Dock(
            "Query Test Dock",
            new DockLocation("Terminal A", "Berth 1", 100, 200, 10),
            150.0,
            25.0,
            12.0,
            3,
            new List<VesselType>()
        );

        _mockDocksRepository.Setup(r => r.GetDockById(It.IsAny<int>()))
            .ReturnsAsync(dock);

        // Act
        var result = await _service.GetDockById(1);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Query Test Dock", result.Name);
        _mockDocksRepository.Verify(r => r.GetDockById(1), Times.Once);
    }

    [Fact]
    public async Task GetDockById_NonExistentId_ThrowsNotFoundException()
    {
        // Arrange
        _mockDocksRepository.Setup(r => r.GetDockById(It.IsAny<int>()))
            .ReturnsAsync((Domain.Dock.Dock?)null);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.GetDockById(999));
    }

    [Fact]
    public async Task SearchDocks_ByNameOrLocation_ReturnsMatchingDocks()
    {
        // Arrange
        var docks = new List<Domain.Dock.Dock>
        {
            new Domain.Dock.Dock("North Dock A", new DockLocation("North Terminal", "Berth 1", 0, 0, 0), 100, 20, 10, 2, new List<VesselType>()),
            new Domain.Dock.Dock("North Dock B", new DockLocation("North Terminal", "Berth 2", 100, 0, 0), 120, 25, 12, 3, new List<VesselType>())
        };

        _mockDocksRepository.Setup(r => r.SearchDocks(It.IsAny<string>()))
            .ReturnsAsync(docks);

        // Act
        var result = await _service.SearchDocks("North");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(2, result.Count);
        Assert.All(result, d => Assert.Contains("North", d.Name + d.Terminal));
        _mockDocksRepository.Verify(r => r.SearchDocks("North"), Times.Once);
    }

    [Fact]
    public async Task SearchDocksByVesselType_ReturnsMatchingDocks()
    {
        // Arrange
        var vesselType = new VesselType(
            "Container Ship",
            "Standard container vessel",
            100,
            new VesselDimensions(10, 5, 2),
            new VesselMeasurements(100, 20, 9)
        );
        typeof(VesselType).GetProperty("Id")!.SetValue(vesselType, new VesselTypeId(1));

        var docks = new List<Domain.Dock.Dock>
        {
            new Domain.Dock.Dock("Dock 1", new DockLocation("Terminal A", "Berth 1", 0, 0, 0), 150, 30, 15, 2, new List<VesselType> { vesselType })
        };

        _mockDocksRepository.Setup(r => r.SearchDocksByVesselType(It.IsAny<int>()))
            .ReturnsAsync(docks);

        // Act
        var result = await _service.SearchDocksByVesselType(1);

        // Assert
        Assert.NotNull(result);
        Assert.Single(result);
        Assert.Contains(result, d => d.AllowedVesselTypeIds.Any());
        _mockDocksRepository.Verify(r => r.SearchDocksByVesselType(1), Times.Once);
    }

    #endregion
}
