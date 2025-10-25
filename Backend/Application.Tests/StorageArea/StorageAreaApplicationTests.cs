using Application.StorageArea;
using Application.StorageArea.Dtos;
using Domain.Dock;
using Domain.StorageArea;
using Domain.Shared;
using Domain.Vessel;
using Infrastructure;
using Infrastructure.Dock;
using Infrastructure.StorageArea;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Application.Tests.StorageArea;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = aplicação
/// Black-box functional integration tests with SUT = Application (Service + Repository + Database)
/// Uses in-memory database to test the full application stack without external dependencies
/// </summary>
public class StorageAreaApplicationTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private IStorageAreaRepository _repository = null!;
    private IUnitOfWork _unitOfWork = null!;
    private StorageAreaService _service = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();

        _repository = new StorageAreaRepository(_context);
        _unitOfWork = new UnitOfWork(_context);
        _service = new StorageAreaService(_repository, _unitOfWork);

        // Seed docks
        await SeedDocks();
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task RegisterStorageArea_CompleteFlow_PersistsToDatabase()
    {
        // Arrange
        var dto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Zone A1",
            MaxCapacityTEU = 1000,
            CurrentOccupancyTEU = 500,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        // Act
        var result = await _service.RegisterStorageArea(dto);

        // Assert
        var retrieved = await _context.StorageAreas.FirstOrDefaultAsync(sa => sa.Location == "Zone A1");
        Assert.NotNull(retrieved);
        Assert.Equal(dto.Type, retrieved.Type);
        Assert.Equal(dto.MaxCapacityTEU, retrieved.MaxCapacityTEU);
    }

    [Fact]
    public async Task UpdateStorageArea_CompleteFlow_PersistsChanges()
    {
        // Arrange - Create storage area
        var createDto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Original Zone",
            MaxCapacityTEU = 1000,
            CurrentOccupancyTEU = 500,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };
        var created = await _service.RegisterStorageArea(createDto);

        var updateDto = new UpdateStorageAreaDto
        {
            Type = StorageAreaType.WAREHOUSE,
            Location = "Updated Zone",
            MaxCapacityTEU = 1500,
            CurrentOccupancyTEU = 750,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        // Act
        await _service.UpdateStorageArea(Guid.Parse(created.Id.Value), updateDto);

        // Assert
        var retrieved = await _context.StorageAreas.FirstOrDefaultAsync(sa => sa.Location == "Updated Zone");
        Assert.NotNull(retrieved);
        Assert.Equal(StorageAreaType.WAREHOUSE, retrieved.Type);
        Assert.Equal(1500, retrieved.MaxCapacityTEU);
    }

    [Fact]
    public async Task SearchStorageAreas_ByLocation_ReturnsMatchingAreas()
    {
        // Arrange
        await _service.RegisterStorageArea(new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "North Zone A",
            MaxCapacityTEU = 1000,
            CurrentOccupancyTEU = 500,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        });

        await _service.RegisterStorageArea(new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "North Zone B",
            MaxCapacityTEU = 800,
            CurrentOccupancyTEU = 400,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        });

        // Act
        var result = await _service.SearchStorageAreas("North", null);

        // Assert
        Assert.True(result.Count >= 2);
        Assert.All(result, sa => Assert.Contains("North", sa.Location));
    }

    private async Task SeedDocks()
    {
        var docks = new[]
        {
            new Domain.Dock.Dock("Dock 1", new DockLocation("Terminal A", "Berth 1", 0.0, 0.0, 0.0), 100.0, 10.0, 8.0, 2, new List<VesselType>()),
            new Domain.Dock.Dock("Dock 2", new DockLocation("Terminal A", "Berth 2", 100.0, 0.0, 0.0), 120.0, 12.0, 9.0, 3, new List<VesselType>()),
            new Domain.Dock.Dock("Dock 3", new DockLocation("Terminal B", "Berth 1", 200.0, 0.0, 0.0), 150.0, 15.0, 10.0, 4, new List<VesselType>())
        };

        foreach (var dock in docks)
        {
            _context.Docks.Add(dock);
        }
        await _context.SaveChangesAsync();
    }
}
