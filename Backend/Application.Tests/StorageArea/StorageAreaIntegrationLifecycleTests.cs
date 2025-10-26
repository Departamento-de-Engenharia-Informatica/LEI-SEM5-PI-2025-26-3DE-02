using Application.StorageArea;
using Application.StorageArea.Dtos;
using Domain.StorageArea;
using Infrastructure;
using Infrastructure.StorageArea;
using Microsoft.EntityFrameworkCore;
using Domain.Shared;
using Xunit;

namespace Application.Tests.StorageArea;

public class StorageAreaIntegrationLifecycleTests : IAsyncLifetime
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
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task CreateUpdateSearch_CompleteLifecycle_Works()
    {
        // Create
        var createDto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Lifecycle Zone",
            MaxCapacityTEU = 1000,
            CurrentOccupancyTEU = 100,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        var created = await _service.RegisterStorageArea(createDto);

        Assert.NotNull(created);
        Assert.Equal(createDto.Location, created.Location);
        Assert.Equal(createDto.MaxCapacityTEU, created.MaxCapacityTEU);

        // Update
        var updateDto = new UpdateStorageAreaDto
        {
            Type = StorageAreaType.WAREHOUSE,
            Location = "Lifecycle Zone Updated",
            MaxCapacityTEU = 1200,
            CurrentOccupancyTEU = 150,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        await _service.UpdateStorageArea(Guid.Parse(created.Id.Value), updateDto);

        // Get by id and verify update
        var retrieved = await _service.GetStorageAreaById(Guid.Parse(created.Id.Value));
        Assert.NotNull(retrieved);
        Assert.Equal(updateDto.Location, retrieved.Location);
        Assert.Equal(updateDto.MaxCapacityTEU, retrieved.MaxCapacityTEU);

        // Search by location substring
        var results = await _service.SearchStorageAreas("Lifecycle", null);
    Assert.NotNull(results);
    var combinedLocations = string.Join(";", results.Select(r => r.Location));
    Assert.Contains("Lifecycle", combinedLocations);
    }
}
