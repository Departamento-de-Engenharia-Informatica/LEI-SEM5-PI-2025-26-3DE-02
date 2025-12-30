using Application.Dock;
using Application.Dock.Dtos;
using Domain.Common;
using Domain.Dock;
using Domain.Vessel;
using Infrastructure;
using Infrastructure.Dock;
using Infrastructure.Vessel;
using Microsoft.EntityFrameworkCore;

namespace Application.Tests.Dock;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = aplicação
/// Black-box functional integration tests with SUT = Application (Service + Repository + Database)
/// Uses in-memory database to test the full application stack without external dependencies
/// </summary>
public class DockApplicationTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private IDocksRepository _docksRepository = null!;
    private IVesselTypeRepository _vesselTypeRepository = null!;
    private DockService _service = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();

        _docksRepository = new DocksRepository(_context);
        _vesselTypeRepository = new VesselTypeRepository(_context);
        _service = new DockService(_docksRepository, _vesselTypeRepository);

        // Seed vessel types for testing
        await SeedVesselTypes();
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    #region Registration Tests

    [Fact]
    public async Task RegisterDock_CompleteFlow_PersistsToDatabase()
    {
        // Arrange
        var dto = new CreateDockDto
        {
            Name = "App Test Dock 1",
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

        // Act
        await _service.RegisterDock(dto);

        // Assert
        var retrieved = await _context.Docks.FirstOrDefaultAsync(d => d.Name == "App Test Dock 1");
        Assert.NotNull(retrieved);
        Assert.Equal(dto.Name, retrieved.Name);
        Assert.Equal(dto.Length, retrieved.Length);
        Assert.Equal(dto.Depth, retrieved.Depth);
        Assert.Equal(dto.Terminal, retrieved.Location.Terminal);
        Assert.Equal(dto.Berth, retrieved.Location.Berth);
    }

    [Fact]
    public async Task RegisterDock_WithVesselTypes_PersistsRelationship()
    {
        // Arrange
        // Get the actual seeded vessel type ID
        var seededVesselType = await _context.VesselTypes.FirstAsync();
        var vesselTypeId = seededVesselType.Id.AsInt();
        
        var dto = new CreateDockDto
        {
            Name = "Dock with Vessel Types",
            Terminal = "Terminal B",
            Berth = "Berth 2",
            X = 150.0,
            Y = 250.0,
            Z = 15.0,
            Length = 200.0,
            Depth = 40.0,
            MaxDraft = 18.0,
            NumberOfSTSCranes = 4,
            AllowedVesselTypeIds = new List<int> { vesselTypeId }
        };

        // Act
        await _service.RegisterDock(dto);

        // Assert
        var retrieved = await _context.Docks
            .Include(d => d.AllowedVesselTypes)
            .FirstOrDefaultAsync(d => d.Name == "Dock with Vessel Types");
        Assert.NotNull(retrieved);
        Assert.Single(retrieved.AllowedVesselTypes);
        Assert.Equal("Container Ship", retrieved.AllowedVesselTypes.First().Name);
    }

    [Fact]
    public async Task RegisterDock_DuplicateName_ThrowsConflictException()
    {
        // Arrange
        var dto1 = new CreateDockDto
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

        var dto2 = new CreateDockDto
        {
            Name = "Duplicate Dock", // Same name
            Terminal = "Terminal B",
            Berth = "Berth 2",
            X = 200.0,
            Y = 300.0,
            Z = 20.0,
            Length = 180.0,
            Depth = 30.0,
            MaxDraft = 15.0,
            NumberOfSTSCranes = 4,
            AllowedVesselTypeIds = new List<int>()
        };

        await _service.RegisterDock(dto1);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(() => _service.RegisterDock(dto2));
    }

    [Fact]
    public async Task RegisterDock_DuplicateLocation_ThrowsConflictException()
    {
        // Arrange
        var dto1 = new CreateDockDto
        {
            Name = "Dock A",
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

        var dto2 = new CreateDockDto
        {
            Name = "Dock B",
            Terminal = "Terminal A", // Same terminal
            Berth = "Berth 1",       // Same berth
            X = 200.0,
            Y = 300.0,
            Z = 20.0,
            Length = 180.0,
            Depth = 30.0,
            MaxDraft = 15.0,
            NumberOfSTSCranes = 4,
            AllowedVesselTypeIds = new List<int>()
        };

        await _service.RegisterDock(dto1);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(() => _service.RegisterDock(dto2));
    }

    #endregion

    #region Update Tests

    [Fact]
    public async Task UpdateDock_CompleteFlow_PersistsChanges()
    {
        // Arrange - Create dock first
        var createDto = new CreateDockDto
        {
            Name = "Original Dock",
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
        var created = await _service.RegisterDock(createDto);

        var updateDto = new UpdateDockDto(
            Name: "Updated Dock",
            Terminal: "Terminal B",
            Berth: "Berth 2",
            Length: 180.0,
            Depth: 30.0,
            MaxDraft: 14.0,
            NumberOfSTSCranes: 4,
            X: 150.0,
            Y: 250.0,
            Z: 15.0,
            Rotation: 0.0,
            AllowedVesselTypeIds: new List<int>()
        );

        // Act
        await _service.UpdateDock(created!.Id, updateDto);

        // Assert
        var retrieved = await _context.Docks.FirstOrDefaultAsync(d => d.Id == created.Id);
        Assert.NotNull(retrieved);
        Assert.Equal("Updated Dock", retrieved.Name);
        Assert.Equal(180.0, retrieved.Length);
        Assert.Equal("Terminal B", retrieved.Location.Terminal);
    }

    [Fact]
    public async Task UpdateDock_NonExistentId_ThrowsNotFoundException()
    {
        // Arrange
        var updateDto = new UpdateDockDto(
            Name: "Updated Dock",
            Terminal: "Terminal B",
            Berth: "Berth 2",
            Length: 180.0,
            Depth: 30.0,
            MaxDraft: 14.0,
            NumberOfSTSCranes: 4,
            X: 150.0,
            Y: 250.0,
            Z: 15.0,
            Rotation: 0.0,
            AllowedVesselTypeIds: new List<int>()
        );

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.UpdateDock(999, updateDto));
    }

    [Fact]
    public async Task UpdateDock_WithVesselTypes_UpdatesRelationship()
    {
        // Arrange - Create dock without vessel types
        var createDto = new CreateDockDto
        {
            Name = "Dock Without Vessels",
            Terminal = "Terminal A",
            Berth = "Berth 3",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 200.0,
            Depth = 40.0,
            MaxDraft = 18.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        };
        var created = await _service.RegisterDock(createDto);

        // Get the actual seeded vessel type ID
        var seededVesselType = await _context.VesselTypes.FirstAsync();
        var vesselTypeId = seededVesselType.Id.AsInt();

        // Update with vessel type
        var updateDto = new UpdateDockDto(
            Name: "Dock With Vessels",
            Terminal: "Terminal A",
            Berth: "Berth 3",
            Length: 200.0,
            Depth: 40.0,
            MaxDraft: 18.0,
            NumberOfSTSCranes: 3,
            X: 100.0,
            Y: 200.0,
            Z: 10.0,
            Rotation: 0.0,
            AllowedVesselTypeIds: new List<int> { vesselTypeId }
        );

        // Act
        await _service.UpdateDock(created!.Id, updateDto);

        // Assert
        var retrieved = await _context.Docks
            .Include(d => d.AllowedVesselTypes)
            .FirstOrDefaultAsync(d => d.Id == created.Id);
        Assert.NotNull(retrieved);
        Assert.Single(retrieved.AllowedVesselTypes);
    }

    #endregion

    #region Query Tests

    [Fact]
    public async Task GetDocks_ReturnsAllPersistedDocks()
    {
        // Arrange - Create multiple docks
        await _service.RegisterDock(new CreateDockDto
        {
            Name = "Query Dock 1",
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
        });

        await _service.RegisterDock(new CreateDockDto
        {
            Name = "Query Dock 2",
            Terminal = "Terminal B",
            Berth = "Berth 1",
            X = 200.0,
            Y = 300.0,
            Z = 15.0,
            Length = 180.0,
            Depth = 30.0,
            MaxDraft = 14.0,
            NumberOfSTSCranes = 4,
            AllowedVesselTypeIds = new List<int>()
        });

        // Act
        var result = await _service.GetDocks();

        // Assert
        Assert.True(result.Count >= 2);
        Assert.Contains(result, d => d.Name == "Query Dock 1");
        Assert.Contains(result, d => d.Name == "Query Dock 2");
    }

    [Fact]
    public async Task GetDockById_ReturnsCorrectDock()
    {
        // Arrange
        var created = await _service.RegisterDock(new CreateDockDto
        {
            Name = "Get By Id Dock",
            Terminal = "Terminal A",
            Berth = "Berth 5",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 25.0,
            MaxDraft = 12.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        });

        // Act
        var result = await _service.GetDockById(created!.Id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Get By Id Dock", result.Name);
        Assert.Equal(created.Id, result.Id);
    }

    [Fact]
    public async Task SearchDocks_ByName_ReturnsMatchingDocks()
    {
        // Arrange
        await _service.RegisterDock(new CreateDockDto
        {
            Name = "North Terminal Dock A",
            Terminal = "Terminal A",
            Berth = "Berth 6",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 25.0,
            MaxDraft = 12.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        });

        await _service.RegisterDock(new CreateDockDto
        {
            Name = "North Terminal Dock B",
            Terminal = "Terminal A",
            Berth = "Berth 7",
            X = 200.0,
            Y = 300.0,
            Z = 15.0,
            Length = 180.0,
            Depth = 30.0,
            MaxDraft = 14.0,
            NumberOfSTSCranes = 4,
            AllowedVesselTypeIds = new List<int>()
        });

        // Act
        var result = await _service.SearchDocks("North");

        // Assert
        Assert.True(result.Count >= 2);
        Assert.All(result, d => Assert.Contains("North", d.Name));
    }

    [Fact]
    public async Task SearchDocksByVesselType_ReturnsOnlyCompatibleDocks()
    {
        // Arrange - Create dock with specific vessel type
        // Get the actual seeded vessel type ID
        var seededVesselType = await _context.VesselTypes.FirstAsync();
        var vesselTypeId = seededVesselType.Id.AsInt();
        
        await _service.RegisterDock(new CreateDockDto
        {
            Name = "Container Dock",
            Terminal = "Terminal C",
            Berth = "Berth 1",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 200.0,
            Depth = 40.0,
            MaxDraft = 18.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int> { vesselTypeId }
        });

        await _service.RegisterDock(new CreateDockDto
        {
            Name = "General Dock",
            Terminal = "Terminal C",
            Berth = "Berth 2",
            X = 200.0,
            Y = 300.0,
            Z = 15.0,
            Length = 180.0,
            Depth = 30.0,
            MaxDraft = 14.0,
            NumberOfSTSCranes = 4,
            AllowedVesselTypeIds = new List<int>() // No specific vessel types
        });

        // Act
        var result = await _service.SearchDocksByVesselType(vesselTypeId);

        // Assert
        Assert.NotEmpty(result);
        Assert.Contains(result, d => d.Name == "Container Dock");
        Assert.DoesNotContain(result, d => d.Name == "General Dock");
    }

    #endregion

    #region Helper Methods

    private async Task SeedVesselTypes()
    {
        var vesselType = new VesselType(
            "Container Ship",
            "Standard container vessel",
            100,
            new VesselDimensions(10, 5, 2),
            new VesselMeasurements(100, 20, 9)
        );

        _context.VesselTypes.Add(vesselType);
        await _context.SaveChangesAsync();
    }

    #endregion
}
