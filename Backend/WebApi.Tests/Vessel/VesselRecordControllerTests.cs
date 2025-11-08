using Application.Vessel;
using Application.Vessel.Dtos;
using Domain.Vessel;
using Microsoft.AspNetCore.Mvc;
using Moq;
using WebApi.Controllers;

namespace WebApi.Tests.Vessel;

public class VesselRecordControllerTests
{
    private readonly Mock<IVesselRecordService> _mockService;
    private readonly VesselRecordController _controller;

    public VesselRecordControllerTests()
    {
        _mockService = new Mock<IVesselRecordService>();
        _controller = new VesselRecordController(_mockService.Object);
    }

    [Fact]
    public async Task GetVesselRecords_ReturnsOkWithList()
    {
        // Arrange
        var expectedRecords = new List<VesselRecordDto>
        {
            CreateVesselRecordDto("IMO 1234567", "Test Vessel")
        };
        _mockService.Setup(s => s.GetVesselRecords())
            .ReturnsAsync(expectedRecords);

        // Act
        var result = await _controller.GetVesselRecords();

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualRecords = Assert.IsType<List<VesselRecordDto>>(okResult.Value);
        Assert.Single(actualRecords);
        _mockService.Verify(s => s.GetVesselRecords(), Times.Once);
    }

    [Fact]
    public async Task GetVesselRecordByImo_ReturnsOkWithRecord()
    {
        // Arrange
        var imo = "IMO 1234567";
        var expectedRecord = CreateVesselRecordDto(imo, "Test Vessel");
        _mockService.Setup(s => s.GetVesselRecordByImo(It.IsAny<Imo>()))
            .ReturnsAsync(expectedRecord);

        // Act
        var result = await _controller.GetVesselRecordByImo("IMO 1234567");

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualRecord = Assert.IsType<VesselRecordDto>(okResult.Value);
        Assert.Equal(imo, actualRecord.ImoNumber);
    }

    [Fact]
    public async Task SearchVesselRecords_ReturnsOkWithFilteredList()
    {
        // Arrange
        var searchTerm = "Test";
        var expectedRecords = new List<VesselRecordDto>
        {
            CreateVesselRecordDto("IMO 1234567", "Test Vessel")
        };
        _mockService.Setup(s => s.SearchVesselRecords(searchTerm))
            .ReturnsAsync(expectedRecords);

        // Act
        var result = await _controller.SearchVesselRecords(searchTerm);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var actualRecords = Assert.IsType<List<VesselRecordDto>>(okResult.Value);
        Assert.Single(actualRecords);
    }

    [Fact]
    public async Task RegisterVesselRecord_ReturnsCreatedAtAction()
    {
        // Arrange
        var createDto = new CreateVesselRecordDto(
            ImoNumber: 123456,
            Name: "New Vessel",
            VesselTypeId: 1,
            VesselOwner: "Owner Corp",
            VesselOperator: "Operator Inc",
            Length: 200.0,
            Beam: 30.0,
            Draft: 10.0
        );
        var createdRecord = CreateVesselRecordDto("IMO 1234567", "New Vessel");
        _mockService.Setup(s => s.RegisterVesselRecord(createDto))
            .ReturnsAsync(createdRecord);

        // Act
        var result = await _controller.RegisterVesselRecord(createDto);

        // Assert
        var createdResult = Assert.IsType<CreatedAtActionResult>(result.Result);
        Assert.Equal(nameof(VesselRecordController.GetVesselRecordByImo), createdResult.ActionName);
        var returnedRecord = Assert.IsType<VesselRecordDto>(createdResult.Value);
        Assert.Equal("IMO 1234567", returnedRecord.ImoNumber);
    }

    [Fact]
    public async Task UpdateVesselRecord_ReturnsNoContent()
    {
        // Arrange
        var imo = "IMO 1234567";
        var updateDto = new UpdateVesselRecordDto(
            Name: "Updated Vessel",
            VesselTypeId: 1,
            VesselOwner: "Owner Corp",
            VesselOperator: "Operator Inc",
            Length: 200.0,
            Beam: 30.0,
            Draft: 10.0
        );
        var updatedRecord = CreateVesselRecordDto(imo, "Updated Vessel");
        _mockService.Setup(s => s.UpdateVesselRecord(It.IsAny<Imo>(), updateDto))
            .ReturnsAsync(updatedRecord);

        // Act
        var result = await _controller.UpdateVesselRecord(imo, updateDto);

        // Assert
        Assert.IsType<NoContentResult>(result);
        _mockService.Verify(s => s.UpdateVesselRecord(It.IsAny<Imo>(), updateDto), Times.Once);
    }

    private static VesselRecordDto CreateVesselRecordDto(string imo, string name)
    {
        return new VesselRecordDto(
            ImoNumber: imo,
            Name: name,
            VesselOwner: "Owner Corp",
            VesselOperator: "Operator Inc",
            Length: 200.0,
            Beam: 30.0,
            Draft: 10.0,
            VesselType: new VesselTypeDto(
                Name: "Container Ship",
                Description: "Standard container vessel",
                Capacity: 5000,
                MaxNumberOfRows: 10,
                MaxNumberOfBays: 20,
                MaxNumberOfTiers: 8
            )
        );
    }
}
