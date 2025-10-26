namespace Application.Tests.Vessel;

using Application.Vessel;
using Application.Vessel.Dtos;
using Domain.Common;
using Domain.Vessel;
using Infrastructure;
using Infrastructure.Vessel;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Domain.Shared;

public class VesselTypeIntegrationTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private IVesselTypeRepository _repository = null!;
    private IUnitOfWork _unitOfWork = null!;
    private VesselTypeService _service = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();

        _repository = new VesselTypeRepository(_context);
        _unitOfWork = new UnitOfWork(_context);
        _service = new VesselTypeService(_repository, _unitOfWork);
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task RegisterVesselType_ShouldPersist_ThroughFullStack()
    {
        var dto = new CreateVesselTypeDto(
            "Container Ship",
            "Large container vessel",
            1000,
            10,
            20,
            8,
            150.5,
            25.3,
            12.0);
        
        var result = await _service.RegisterVesselType(dto);
        
        var retrieved = await _service.GetVesselTypeById(new VesselTypeId(result!.Id));
        Assert.NotNull(retrieved);
        Assert.Equal(dto.Name, retrieved.Name);
        Assert.Equal(dto.Description, retrieved.Description);
        Assert.Equal(dto.Capacity, retrieved.Capacity);
    }

    [Fact]
    public async Task RegisterVesselType_WithDuplicate_ShouldThrowConflict()
    {
        var dto = new CreateVesselTypeDto("Tanker", "Oil tanker", 450, 5, 15, 6, 120.0, 20.0, 9.0);
        await _service.RegisterVesselType(dto);
        
        await Assert.ThrowsAsync<ConflictHttpException>(() =>
            _service.RegisterVesselType(dto));
    }

    [Fact]
    public async Task UpdateVesselType_ShouldPersist_ThroughFullStack()
    {
        var createDto = new CreateVesselTypeDto("Cargo", "General cargo", 480, 8, 12, 5, 100.0, 18.0, 8.0);
        var created = await _service.RegisterVesselType(createDto);

        var updateDto = new UpdateVesselTypeDto(
            "Updated Cargo",
            "Updated description",
            600,
            9,
            13,
            6,
            110.0,
            19.0,
            9.0);
        
        await _service.UpdateVesselType(new VesselTypeId(created!.Id), updateDto);
        
        var updated = await _service.GetVesselTypeById(new VesselTypeId(created.Id));
        Assert.Equal("Updated Cargo", updated.Name);
        Assert.Equal("Updated description", updated.Description);
        Assert.Equal(600, updated.Capacity);
        Assert.Equal(110.0, updated.Length);
    }

    [Fact]
    public async Task UpdateVesselType_NonExistent_ShouldThrowNotFound()
    {
        var updateDto = new UpdateVesselTypeDto("Test", "Test", 100, 1, 1, 1, 10.0, 5.0, 3.0);
        
        await Assert.ThrowsAsync<NotFoundHttpException>(() =>
            _service.UpdateVesselType(new VesselTypeId(999), updateDto));
    }

    [Fact]
    public async Task GetVesselTypes_ShouldReturnAll_AfterMultipleInserts()
    {
        await _service.RegisterVesselType(
            new CreateVesselTypeDto("Type1", "Desc1", 100, 5, 10, 4, 50.0, 10.0, 4.0));
        await _service.RegisterVesselType(
            new CreateVesselTypeDto("Type2", "Desc2", 200, 6, 12, 5, 60.0, 12.0, 5.0));
        await _service.RegisterVesselType(
            new CreateVesselTypeDto("Type3", "Desc3", 300, 7, 14, 6, 70.0, 14.0, 6.0));

        var result = await _service.GetVesselTypes();
        
        Assert.Equal(3, result.Count);
        Assert.Contains(result, v => v.Name == "Type1");
        Assert.Contains(result, v => v.Name == "Type2");
        Assert.Contains(result, v => v.Name == "Type3");
    }

    [Fact]
    public async Task SearchVesselTypes_ShouldFilterCorrectly_ThroughFullStack()
    {
        await _service.RegisterVesselType(
            new CreateVesselTypeDto("Container", "Large", 1000, 10, 20, 8, 150.0, 25.0, 12.0));
        await _service.RegisterVesselType(
            new CreateVesselTypeDto("Tanker", "Oil carrier", 800, 8, 18, 7, 140.0, 23.0, 11.0));
        await _service.RegisterVesselType(
            new CreateVesselTypeDto("Bulk", "Dry bulk", 450, 6, 15, 6, 130.0, 22.0, 10.0));
        
        var results = await _service.SearchVesselTypes("oil");
        
        Assert.Single(results);
        Assert.Equal("Tanker", results[0].Name);
    }

    [Fact]
    public async Task GetVesselTypeById_NonExistent_ShouldThrowNotFound()
    {
        await Assert.ThrowsAsync<NotFoundHttpException>(() =>
            _service.GetVesselTypeById(new VesselTypeId(999)));
    }

    [Fact]
    public async Task CompleteLifecycle_CreateUpdateSearch_ShouldWork()
    {
        var createDto = new CreateVesselTypeDto("Lifecycle", "Test", 100, 5, 10, 4, 50.0, 10.0, 4.0);
        var created = await _service.RegisterVesselType(createDto);

        var updateDto = new UpdateVesselTypeDto("Lifecycle Updated", "Test Updated", 150, 6, 11, 5, 55.0, 11.0, 5.0);
        await _service.UpdateVesselType(new VesselTypeId(created!.Id), updateDto);

        var searched = await _service.SearchVesselTypes("lifecycle");
        
        Assert.Single(searched);
        Assert.Equal("Lifecycle Updated", searched[0].Name);
        Assert.Equal(150, searched[0].Capacity);
    }
}