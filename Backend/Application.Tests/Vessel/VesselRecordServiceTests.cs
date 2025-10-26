namespace Application.Tests.Vessel;

using Application.Vessel;
using Application.Vessel.Dtos;
using Domain.Common;
using Domain.Vessel;
using Domain.Shared;
using Moq;
using Xunit;

public class VesselRecordServiceTests
{
    private readonly Mock<IVesselRecordRepository> _mockVesselRecordRepository;
    private readonly Mock<IVesselTypeRepository> _mockVesselTypeRepository;
    private readonly Mock<IUnitOfWork> _mockUnitOfWork;
    private readonly VesselRecordService _service;
    private readonly VesselType _defaultVesselType;

    public VesselRecordServiceTests()
    {
        _mockVesselRecordRepository = new Mock<IVesselRecordRepository>();
        _mockVesselTypeRepository = new Mock<IVesselTypeRepository>();
        _mockUnitOfWork = new Mock<IUnitOfWork>();
        _service = new VesselRecordService(
            _mockVesselRecordRepository.Object,
            _mockVesselTypeRepository.Object,
            _mockUnitOfWork.Object);

        _defaultVesselType = CreateVesselTypeWithId(1, "Container Ship", "Large vessel");
    }

    [Fact]
    public async Task RegisterVesselRecord_ValidData_SavesAndCommits()
    {
        // Arrange
        var dto = new CreateVesselRecordDto(
            123456,
            "MV Atlantic",
            1,
            "Atlantic Shipping Co.",
            "Ocean Operators Ltd.",
            140.0,
            24.0,
            11.0);

        _mockVesselTypeRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync(_defaultVesselType);
        _mockVesselRecordRepository.Setup(r => r.VesselRecordExists(It.IsAny<Imo>(), It.IsAny<string>(), null))
            .ReturnsAsync(false);
        _mockVesselRecordRepository.Setup(r => r.AddAsync(It.IsAny<VesselRecord>()))
            .Returns((Task.FromResult((VesselRecord)null!)));
        _mockVesselRecordRepository.Setup(r => r.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync(CreateVesselRecord(123456, "MV Atlantic", 1, "Atlantic Shipping Co.", "Ocean Operators Ltd."));
        _mockUnitOfWork.Setup(u => u.CommitAsync()).ReturnsAsync(1);

        // Act
        var result = await _service.RegisterVesselRecord(dto);

        // Assert
        _mockVesselRecordRepository.Verify(r => r.AddAsync(It.IsAny<VesselRecord>()), Times.Once);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Once);
        Assert.NotNull(result);
        Assert.Equal(dto.Name, result.Name);
        Assert.Equal(dto.OwnerName, result.VesselOwnerName);
        Assert.Equal(dto.OperatorName, result.VesselOperatorName);
    }

    [Fact]
    public async Task RegisterVesselRecord_NonExistentVesselType_ThrowsNotFound()
    {
        // Arrange
        var dto = new CreateVesselRecordDto(
            123456, "MV Test", 999, "Owner", "Operator", 140.0, 24.0, 11.0);

        _mockVesselTypeRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync((VesselType?)null);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(async () =>
            await _service.RegisterVesselRecord(dto));

        _mockVesselRecordRepository.Verify(r => r.AddAsync(It.IsAny<VesselRecord>()), Times.Never);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Never);
    }

    [Fact]
    public async Task RegisterVesselRecord_DuplicateImoOrName_ThrowsConflict()
    {
        // Arrange
        var dto = new CreateVesselRecordDto(
            123456, "MV Duplicate", 1, "Owner", "Operator", 140.0, 24.0, 11.0);

        _mockVesselTypeRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync(_defaultVesselType);
        _mockVesselRecordRepository.Setup(r => r.VesselRecordExists(It.IsAny<Imo>(), It.IsAny<string>(), null))
            .ReturnsAsync(true);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(async () =>
            await _service.RegisterVesselRecord(dto));

        _mockVesselRecordRepository.Verify(r => r.AddAsync(It.IsAny<VesselRecord>()), Times.Never);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Never);
    }

    [Fact]
    public async Task RegisterVesselRecord_ExcessiveMeasurements_ThrowsConflict()
    {
        // Arrange
        var dto = new CreateVesselRecordDto(
            123456, "MV Oversized", 1, "Owner", "Operator", 200.0, 30.0, 15.0);

        _mockVesselTypeRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync(_defaultVesselType);
        _mockVesselRecordRepository.Setup(r => r.VesselRecordExists(It.IsAny<Imo>(), It.IsAny<string>(), null))
            .ReturnsAsync(false);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(async () =>
            await _service.RegisterVesselRecord(dto));

        _mockVesselRecordRepository.Verify(r => r.AddAsync(It.IsAny<VesselRecord>()), Times.Never);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Never);
    }

    [Fact]
    public async Task GetVesselRecords_ReturnsEmptyList_WhenNoRecords()
    {
        // Arrange
        _mockVesselRecordRepository.Setup(r => r.GetAllAsync())
            .ReturnsAsync(new List<VesselRecord>());

        // Act
        var result = await _service.GetVesselRecords();

        // Assert
        Assert.NotNull(result);
        Assert.Empty(result);
    }

    [Fact]
    public async Task GetVesselRecords_ReturnsList_WhenRecordsExist()
    {
        // Arrange
        var vesselRecords = new List<VesselRecord>
        {
            CreateVesselRecord(123456, "MV Alpha", 1, "Owner A", "Operator A"),
            CreateVesselRecord(234567, "MV Beta", 1, "Owner B", "Operator B")
        };

        _mockVesselRecordRepository.Setup(r => r.GetAllAsync())
            .ReturnsAsync(vesselRecords);

        // Act
        var result = await _service.GetVesselRecords();

        // Assert
        Assert.Equal(2, result.Count);
        Assert.Equal("MV Alpha", result[0].Name);
        Assert.Equal("MV Beta", result[1].Name);
    }

    [Fact]
    public async Task GetVesselRecordByImo_ReturnsDto_WhenExists()
    {
        // Arrange
        var vesselRecord = CreateVesselRecord(123456, "MV Test", 1, "Owner", "Operator");
        _mockVesselRecordRepository.Setup(r => r.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync(vesselRecord);

        // Act
        var result = await _service.GetVesselRecordByImo(new Imo(123456));

        // Assert
        Assert.NotNull(result);
        Assert.Equal("MV Test", result.Name);
    }

    [Fact]
    public async Task GetVesselRecordByImo_ThrowsNotFound_WhenNotExists()
    {
        // Arrange
        _mockVesselRecordRepository.Setup(r => r.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync((VesselRecord?)null);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(async () =>
            await _service.GetVesselRecordByImo(new Imo(999999)));
    }

    [Fact]
    public async Task SearchVesselRecords_ReturnsMatchingResults()
    {
        // Arrange
        var vesselRecords = new List<VesselRecord>
        {
            CreateVesselRecord(123456, "Container Ship", 1, "Owner", "Atlantic Operators")
        };

        _mockVesselRecordRepository.Setup(r => r.SearchVesselRecords(It.IsAny<string>()))
            .ReturnsAsync(vesselRecords);

        // Act
        var result = await _service.SearchVesselRecords("atlantic");

        // Assert
        Assert.Single(result);
        Assert.Equal("Atlantic Operators", result[0].VesselOperatorName);
    }

    [Fact]
    public async Task UpdateVesselRecord_ValidData_UpdatesAndCommits()
    {
        // Arrange
        var existingRecord = CreateVesselRecord(123456, "Original Name", 1, "Original Owner", "Original Operator");
        var updateDto = new UpdateVesselRecordDto(
            "Updated Name", 1, "Updated Owner", "Updated Operator", 145.0, 24.5, 11.5);

        _mockVesselRecordRepository.Setup(r => r.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync(existingRecord);
        _mockVesselRecordRepository.Setup(r => r.VesselRecordExists(
                It.IsAny<Imo>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(false);
        _mockVesselTypeRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync(_defaultVesselType);
        _mockUnitOfWork.Setup(u => u.CommitAsync()).ReturnsAsync(1);

        // Act
        var result = await _service.UpdateVesselRecord(new Imo(123456), updateDto);

        // Assert
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Once);
        Assert.NotNull(result);
        Assert.Equal(updateDto.Name, result.Name);
        Assert.Equal(updateDto.OwnerName, result.VesselOwnerName);
    }

    [Fact]
    public async Task UpdateVesselRecord_NonExistent_ThrowsNotFound()
    {
        // Arrange
        var updateDto = new UpdateVesselRecordDto(
            "Test", 1, "Owner", "Operator", 140.0, 24.0, 11.0);

        _mockVesselRecordRepository.Setup(r => r.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync((VesselRecord?)null);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(async () =>
            await _service.UpdateVesselRecord(new Imo(999999), updateDto));

        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Never);
    }

    [Fact]
    public async Task UpdateVesselRecord_DuplicateName_ThrowsConflict()
    {
        // Arrange
        var existingRecord = CreateVesselRecord(123456, "Original", 1, "Owner", "Operator");
        var updateDto = new UpdateVesselRecordDto(
            "Duplicate", 1, "Owner", "Operator", 140.0, 24.0, 11.0);

        _mockVesselRecordRepository.Setup(r => r.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync(existingRecord);
        _mockVesselRecordRepository.Setup(r => r.VesselRecordExists(
                It.IsAny<Imo>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(true);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(async () =>
            await _service.UpdateVesselRecord(new Imo(123456), updateDto));

        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Never);
    }

    [Fact]
    public async Task UpdateVesselRecord_NonExistentVesselType_ThrowsNotFound()
    {
        // Arrange
        var existingRecord = CreateVesselRecord(123456, "Test", 1, "Owner", "Operator");
        var updateDto = new UpdateVesselRecordDto(
            "Test", 999, "Owner", "Operator", 140.0, 24.0, 11.0);

        _mockVesselRecordRepository.Setup(r => r.GetByIdAsync(It.IsAny<Imo>()))
            .ReturnsAsync(existingRecord);
        _mockVesselRecordRepository.Setup(r => r.VesselRecordExists(
                It.IsAny<Imo>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(false);
        _mockVesselTypeRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync((VesselType?)null);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(async () =>
            await _service.UpdateVesselRecord(new Imo(123456), updateDto));

        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Never);
    }

    private static VesselType CreateVesselTypeWithId(int id, string name, string description)
    {
        var vesselType = new VesselType(
            name,
            description,
            1000,
            new VesselDimensions(10, 20, 8),
            new VesselMeasurements(150, 25, 12));

        var backingField = vesselType.GetType().GetField("<Id>k__BackingField",
            System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic);
        backingField?.SetValue(vesselType, new VesselTypeId(id));

        return vesselType;
    }

    private VesselRecord CreateVesselRecord(
        int imoNumber, string name, int vesselTypeId, string owner, string operatorName)
    {
        var imo = new Imo(imoNumber);
        var measurements = new VesselMeasurements(140.0, 24.0, 11.0);
        var vesselRecord = new VesselRecord(
            imo,
            name,
            new VesselTypeId(vesselTypeId),
            owner,
            operatorName,
            measurements);

        // Set VesselType using reflection
        var vesselTypeField = vesselRecord.GetType().GetProperty("VesselType");
        vesselTypeField?.SetValue(vesselRecord, _defaultVesselType);

        return vesselRecord;
    }
}
