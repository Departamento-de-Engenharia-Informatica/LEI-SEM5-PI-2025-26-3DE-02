namespace Application.Tests.Vessel;

using Application.Vessel;
using Application.Vessel.Dtos;
using Domain.Common;
using Domain.Vessel;
using Domain.Shared;
using Infrastructure;
using Infrastructure.Vessel;
using Microsoft.EntityFrameworkCore;
using Xunit;

public class VesselRecordIntegrationTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private IVesselRecordRepository _vesselRecordRepository = null!;
    private IVesselTypeRepository _vesselTypeRepository = null!;
    private IUnitOfWork _unitOfWork = null!;
    private VesselRecordService _service = null!;
    private VesselTypeId _defaultVesselTypeId = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();

        _vesselRecordRepository = new VesselRecordRepository(_context);
        _vesselTypeRepository = new VesselTypeRepository(_context);
        _unitOfWork = new UnitOfWork(_context);
        _service = new VesselRecordService(_vesselRecordRepository, _vesselTypeRepository, _unitOfWork);

        await SeedVesselType();
    }

    private async Task SeedVesselType()
    {
        var vesselType = new VesselType(
            "Container Ship",
            "Large container vessel",
            1000,
            new VesselDimensions(10, 20, 8),
            new VesselMeasurements(150.5, 25.3, 12.0));

        await _vesselTypeRepository.AddAsync(vesselType);
        await _unitOfWork.CommitAsync();

        var saved = await _vesselTypeRepository.GetAllAsync();
        _defaultVesselTypeId = saved.First().Id;
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task RegisterVesselRecord_ShouldPersist_ThroughFullStack()
    {
        // Arrange
        var dto = new CreateVesselRecordDto(
            123456,
            "MV Atlantic",
            _defaultVesselTypeId.AsInt(),
            "Atlantic Shipping Co.",
            "Ocean Operators Ltd.",
            140.0,
            24.0,
            11.0);

        // Act
        var result = await _service.RegisterVesselRecord(dto);

        // Assert
        var retrieved = await _service.GetVesselRecordByImo(new Imo(123456));
        Assert.NotNull(retrieved);
        Assert.Equal(dto.Name, retrieved.Name);
        Assert.Equal(dto.OwnerName, retrieved.VesselOwnerName);
        Assert.Equal(dto.OperatorName, retrieved.VesselOperatorName);
        Assert.Equal(dto.Length, retrieved.Length);
        Assert.Equal(dto.Beam, retrieved.Beam);
        Assert.Equal(dto.Draft, retrieved.Draft);
    }

    [Fact]
    public async Task RegisterVesselRecord_WithDuplicateImo_ShouldThrowConflict()
    {
        // Arrange
        var dto = new CreateVesselRecordDto(
            234567, "MV Pacific", _defaultVesselTypeId.AsInt(),
            "Pacific Owner", "Pacific Operator", 140.0, 24.0, 11.0);
        await _service.RegisterVesselRecord(dto);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(() =>
            _service.RegisterVesselRecord(dto));
    }

    [Fact]
    public async Task RegisterVesselRecord_WithDuplicateName_ShouldThrowConflict()
    {
        // Arrange
        var dto1 = new CreateVesselRecordDto(
            345678, "MV Duplicate", _defaultVesselTypeId.AsInt(),
            "Owner A", "Operator A", 140.0, 24.0, 11.0);
        await _service.RegisterVesselRecord(dto1);

        var dto2 = new CreateVesselRecordDto(
            456789, "MV Duplicate", _defaultVesselTypeId.AsInt(),
            "Owner B", "Operator B", 140.0, 24.0, 11.0);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(() =>
            _service.RegisterVesselRecord(dto2));
    }

    [Fact]
    public async Task RegisterVesselRecord_WithNonExistentVesselType_ShouldThrowNotFound()
    {
        // Arrange
        var dto = new CreateVesselRecordDto(
            567890, "MV Test", 999,
            "Test Owner", "Test Operator", 140.0, 24.0, 11.0);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(() =>
            _service.RegisterVesselRecord(dto));
    }

    [Fact]
    public async Task RegisterVesselRecord_WithExcessiveMeasurements_ShouldThrowConflict()
    {
        // Arrange
        var dto = new CreateVesselRecordDto(
            678901, "MV Oversized", _defaultVesselTypeId.AsInt(),
            "Owner", "Operator", 200.0, 30.0, 15.0); // Exceeds vessel type max

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(() =>
            _service.RegisterVesselRecord(dto));
    }

    [Fact]
    public async Task UpdateVesselRecord_ShouldPersist_ThroughFullStack()
    {
        // Arrange
        var createDto = new CreateVesselRecordDto(
            789012, "MV Original", _defaultVesselTypeId.AsInt(),
            "Original Owner", "Original Operator", 140.0, 24.0, 11.0);
        await _service.RegisterVesselRecord(createDto);

        var updateDto = new UpdateVesselRecordDto(
            "MV Updated",
            _defaultVesselTypeId.AsInt(),
            "Updated Owner",
            "Updated Operator",
            145.0,
            24.5,
            11.5);

        // Act
        await _service.UpdateVesselRecord(new Imo(789012), updateDto);

        // Assert
        var updated = await _service.GetVesselRecordByImo(new Imo(789012));
        Assert.Equal("MV Updated", updated.Name);
        Assert.Equal("Updated Owner", updated.VesselOwnerName);
        Assert.Equal("Updated Operator", updated.VesselOperatorName);
        Assert.Equal(145.0, updated.Length);
    }

    [Fact]
    public async Task UpdateVesselRecord_NonExistent_ShouldThrowNotFound()
    {
        // Arrange
        var updateDto = new UpdateVesselRecordDto(
            "Test", _defaultVesselTypeId.AsInt(), "Owner", "Operator", 100.0, 20.0, 10.0);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(() =>
            _service.UpdateVesselRecord(new Imo(999999), updateDto));
    }

    [Fact]
    public async Task GetVesselRecords_ShouldReturnAll_AfterMultipleInserts()
    {
        // Arrange
        await _service.RegisterVesselRecord(new CreateVesselRecordDto(
            890123, "MV Alpha", _defaultVesselTypeId.AsInt(), "Owner A", "Operator A", 140.0, 24.0, 11.0));
        await _service.RegisterVesselRecord(new CreateVesselRecordDto(
            901234, "MV Beta", _defaultVesselTypeId.AsInt(), "Owner B", "Operator B", 140.0, 24.0, 11.0));
        await _service.RegisterVesselRecord(new CreateVesselRecordDto(
            912345, "MV Gamma", _defaultVesselTypeId.AsInt(), "Owner C", "Operator C", 140.0, 24.0, 11.0));

        // Act
        var result = await _service.GetVesselRecords();

        // Assert
        Assert.Equal(3, result.Count);
        Assert.Contains(result, v => v.Name == "MV Alpha");
        Assert.Contains(result, v => v.Name == "MV Beta");
        Assert.Contains(result, v => v.Name == "MV Gamma");
    }

    [Fact]
    public async Task SearchVesselRecords_ByName_ShouldFilterCorrectly()
    {
        // Arrange
        await _service.RegisterVesselRecord(new CreateVesselRecordDto(
            123450, "Container Ship Alpha",_defaultVesselTypeId.AsInt(), "Owner", "Operator", 140.0, 24.0, 11.0));
        await _service.RegisterVesselRecord(new CreateVesselRecordDto(
            234560, "Tanker Beta", _defaultVesselTypeId.AsInt(), "Owner", "Operator", 140.0, 24.0, 11.0));
        await _service.RegisterVesselRecord(new CreateVesselRecordDto(
            345670, "Bulk Carrier Gamma", _defaultVesselTypeId.AsInt(), "Owner", "Operator", 140.0, 24.0, 11.0));

        // Act
        var results = await _service.SearchVesselRecords("tanker");

        // Assert
        Assert.Single(results);
        Assert.Equal("Tanker Beta", results[0].Name);
    }

    [Fact]
    public async Task SearchVesselRecords_ByOperator_ShouldFilterCorrectly()
    {
        // Arrange
        await _service.RegisterVesselRecord(new CreateVesselRecordDto(
            456780, "MV Ship1", _defaultVesselTypeId.AsInt(), "Owner", "Atlantic Operators", 140.0, 24.0, 11.0));
        await _service.RegisterVesselRecord(new CreateVesselRecordDto(
            567890, "MV Ship2", _defaultVesselTypeId.AsInt(), "Owner", "Pacific Operators", 140.0, 24.0, 11.0));

        // Act
        var results = await _service.SearchVesselRecords("pacific");

        // Assert
        Assert.Single(results);
        Assert.Equal("Pacific Operators", results[0].VesselOperatorName);
    }

    [Fact]
    public async Task SearchVesselRecords_ByImo_ShouldFilterCorrectly()
    {
        // Arrange
        await _service.RegisterVesselRecord(new CreateVesselRecordDto(
            678901, "MV Test1", _defaultVesselTypeId.AsInt(), "Owner", "Operator", 140.0, 24.0, 11.0));
        await _service.RegisterVesselRecord(new CreateVesselRecordDto(
            789012, "MV Test2", _defaultVesselTypeId.AsInt(), "Owner", "Operator", 140.0, 24.0, 11.0));

        // Act
        var results = await _service.SearchVesselRecords("6789");

        // Assert
        Assert.Single(results);
        Assert.Contains("6789", results[0].ImoNumber);
    }

    [Fact]
    public async Task GetVesselRecordByImo_NonExistent_ShouldThrowNotFound()
    {
        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(() =>
            _service.GetVesselRecordByImo(new Imo(999999)));
    }

    [Fact]
    public async Task CompleteLifecycle_CreateUpdateSearch_ShouldWork()
    {
        // Arrange
        var createDto = new CreateVesselRecordDto(
            123457, "MV Lifecycle", _defaultVesselTypeId.AsInt(),
            "Original Owner", "Original Operator", 140.0, 24.0, 11.0);
        await _service.RegisterVesselRecord(createDto);

        // Act - Update
        var updateDto = new UpdateVesselRecordDto(
            "MV Lifecycle Updated", _defaultVesselTypeId.AsInt(),
            "Updated Owner", "Updated Operator", 145.0, 24.5, 11.5);
        await _service.UpdateVesselRecord(new Imo(123457), updateDto);

        // Assert - Search
        var searched = await _service.SearchVesselRecords("lifecycle");
        Assert.Single(searched);
        Assert.Equal("MV Lifecycle Updated", searched[0].Name);
        Assert.Equal("Updated Owner", searched[0].VesselOwnerName);
    }
}