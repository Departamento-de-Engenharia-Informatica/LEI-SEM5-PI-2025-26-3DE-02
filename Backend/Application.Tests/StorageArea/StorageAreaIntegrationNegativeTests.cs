using Application.StorageArea;
using Application.StorageArea.Dtos;
using Domain.StorageArea;
using Domain.Shared;
using Infrastructure;
using Infrastructure.StorageArea;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Domain.Common;

namespace Application.Tests.StorageArea;

public class StorageAreaIntegrationNegativeTests : IAsyncLifetime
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
    public async Task RegisterStorageArea_AssociatedDocksDoNotExist_ThrowsBadRequest()
    {
        var dto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Invalid Docks Zone",
            MaxCapacityTEU = 100,
            CurrentOccupancyTEU = 10,
            ServesAllDocks = false,
            AssociatedDocks = new List<int> { 999 },
            DistanceToDock = new Dictionary<int, double>()
        };

        await Assert.ThrowsAsync<BadRequestHttpException>(async () =>
            await _service.RegisterStorageArea(dto)
        );
    }

    [Fact]
    public async Task UpdateStorageArea_OccupancyExceedsMax_ThrowsBadRequest()
    {
        // Create an area with small capacity via service
        var createDto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Small Zone",
            MaxCapacityTEU = 50,
            CurrentOccupancyTEU = 10,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        var created = await _service.RegisterStorageArea(createDto);

        var updateDto = new UpdateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Small Zone Updated",
            MaxCapacityTEU = 50,
            CurrentOccupancyTEU = 100, // exceeds max
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        await Assert.ThrowsAsync<BadRequestHttpException>(async () =>
            await _service.UpdateStorageArea(Guid.Parse(created.Id.Value), updateDto)
        );
    }

    [Fact]
    public async Task UpdateStorageArea_NotFound_ThrowsNotFound()
    {
        var updateDto = new UpdateStorageAreaDto
        {
            Type = StorageAreaType.WAREHOUSE,
            Location = "Does Not Exist",
            MaxCapacityTEU = 100,
            CurrentOccupancyTEU = 10,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        await Assert.ThrowsAsync<NotFoundHttpException>(async () =>
            await _service.UpdateStorageArea(Guid.NewGuid(), updateDto)
        );
    }
}
