using Application.Vessel;
using Application.Vessel.Dtos;
using Domain.Vessel;
using Microsoft.AspNetCore.Mvc;
using Moq;
using WebApi.Controllers;

namespace WebApi.Tests.Vessel;

public class VesselTypeControllerTests
{
    private readonly Mock<IVesselTypeService> _mockService;
    private readonly VesselTypeController _controller;

    public VesselTypeControllerTests()
    {
        _mockService = new Mock<IVesselTypeService>();
        _controller = new VesselTypeController(_mockService.Object);
    }

    [Fact]
    public async Task GetVesselTypes_ReturnsOkWithList()
    {
        // Arrange
        var expectedTypes = new List<VesselTypeResponseDto>
        {
            CreateVesselTypeResponseDto(1, "Container Ship"),
            CreateVesselTypeResponseDto(2, "Tanker")
        };
        _mockService.Setup(s => s.GetVesselTypes())
            .ReturnsAsync(expectedTypes);

        // Act
        var result = await _controller.GetVesselTypes();

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualTypes = Assert.IsType<List<VesselTypeResponseDto>>(okResult.Value);
        Assert.Equal(2, actualTypes.Count);
        _mockService.Verify(s => s.GetVesselTypes(), Times.Once);
    }

    [Fact]
    public async Task GetVesselTypeById_ReturnsOkWithVesselType()
    {
        // Arrange
        var vesselTypeId = 1;
        var expectedType = CreateVesselTypeResponseDto(vesselTypeId, "Container Ship");
        _mockService.Setup(s => s.GetVesselTypeById(It.IsAny<VesselTypeId>()))
            .ReturnsAsync(expectedType);

        // Act
        var result = await _controller.GetVesselTypeById(vesselTypeId);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualType = Assert.IsType<VesselTypeResponseDto>(okResult.Value);
        Assert.Equal(vesselTypeId, actualType.Id);
        Assert.Equal("Container Ship", actualType.Name);
        _mockService.Verify(s => s.GetVesselTypeById(It.Is<VesselTypeId>(id => id.AsInt() == vesselTypeId)), Times.Once);
    }

    [Fact]
    public async Task SearchVesselTypes_WithSearchTerm_ReturnsOkWithFilteredList()
    {
        // Arrange
        var searchTerm = "Container";
        var expectedTypes = new List<VesselTypeResponseDto>
        {
            CreateVesselTypeResponseDto(1, "Container Ship")
        };
        _mockService.Setup(s => s.SearchVesselTypes(searchTerm))
            .ReturnsAsync(expectedTypes);

        // Act
        var result = await _controller.SearchVesselTypes(searchTerm);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var actualTypes = Assert.IsType<List<VesselTypeResponseDto>>(okResult.Value);
        Assert.Single(actualTypes);
        Assert.Contains("Container", actualTypes[0].Name);
        _mockService.Verify(s => s.SearchVesselTypes(searchTerm), Times.Once);
    }

    [Fact]
    public async Task SearchVesselTypes_WithoutSearchTerm_ReturnsOkWithAllTypes()
    {
        // Arrange
        var expectedTypes = new List<VesselTypeResponseDto>
        {
            CreateVesselTypeResponseDto(1, "Container Ship"),
            CreateVesselTypeResponseDto(2, "Tanker")
        };
        _mockService.Setup(s => s.SearchVesselTypes(null))
            .ReturnsAsync(expectedTypes);

        // Act
        var result = await _controller.SearchVesselTypes(null);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var actualTypes = Assert.IsType<List<VesselTypeResponseDto>>(okResult.Value);
        Assert.Equal(2, actualTypes.Count);
        _mockService.Verify(s => s.SearchVesselTypes(null), Times.Once);
    }

    [Fact]
    public async Task RegisterVesselType_ReturnsCreatedAtAction()
    {
        // Arrange
        var createDto = new CreateVesselTypeDto(
            Name: "New Container Ship",
            Description: "Large container vessel",
            Capacity: 5000,
            MaxNumberOfRows: 10,
            MaxNumberOfBays: 20,
            MaxNumberOfTiers: 8,
            Length: 300.0,
            Beam: 40.0,
            Draft: 15.0
        );
        var createdType = CreateVesselTypeResponseDto(1, "New Container Ship");
        _mockService.Setup(s => s.RegisterVesselType(createDto))
            .ReturnsAsync(createdType);

        // Act
        var result = await _controller.RegisterVesselType(createDto);

        // Assert
        var createdResult = Assert.IsType<CreatedAtActionResult>(result.Result);
        Assert.Equal(nameof(VesselTypeController.GetVesselTypeById), createdResult.ActionName);
        var returnedType = Assert.IsType<VesselTypeResponseDto>(createdResult.Value);
        Assert.Equal("New Container Ship", returnedType.Name);
        _mockService.Verify(s => s.RegisterVesselType(createDto), Times.Once);
    }

    [Fact]
    public async Task UpdateVesselType_ReturnsNoContent()
    {
        // Arrange
        var vesselTypeId = 1;
        var updateDto = new UpdateVesselTypeDto(
            Name: "Updated Container Ship",
            Description: "Updated description",
            Capacity: 6000,
            MaxNumberOfRows: 12,
            MaxNumberOfBays: 22,
            MaxNumberOfTiers: 9,
            Length: 320.0,
            Beam: 42.0,
            Draft: 16.0
        );
        var updatedType = CreateVesselTypeResponseDto(vesselTypeId, "Updated Container Ship");
        _mockService.Setup(s => s.UpdateVesselType(It.IsAny<VesselTypeId>(), updateDto))
            .ReturnsAsync(updatedType);

        // Act
        var result = await _controller.UpdateVesselType(vesselTypeId, updateDto);

        // Assert
        Assert.IsType<NoContentResult>(result);
        _mockService.Verify(s => s.UpdateVesselType(
            It.Is<VesselTypeId>(id => id.AsInt() == vesselTypeId),
            updateDto), Times.Once);
    }

    [Fact]
    public async Task GetVesselTypes_WhenServiceReturnsEmptyList_ReturnsOkWithEmptyList()
    {
        // Arrange
        _mockService.Setup(s => s.GetVesselTypes())
            .ReturnsAsync(new List<VesselTypeResponseDto>());

        // Act
        var result = await _controller.GetVesselTypes();

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var actualTypes = Assert.IsType<List<VesselTypeResponseDto>>(okResult.Value);
        Assert.Empty(actualTypes);
    }

    [Fact]
    public async Task SearchVesselTypes_WithNoMatches_ReturnsOkWithEmptyList()
    {
        // Arrange
        var searchTerm = "NonExistent";
        _mockService.Setup(s => s.SearchVesselTypes(searchTerm))
            .ReturnsAsync(new List<VesselTypeResponseDto>());

        // Act
        var result = await _controller.SearchVesselTypes(searchTerm);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var actualTypes = Assert.IsType<List<VesselTypeResponseDto>>(okResult.Value);
        Assert.Empty(actualTypes);
    }

    private static VesselTypeResponseDto CreateVesselTypeResponseDto(int id, string name)
    {
        return new VesselTypeResponseDto(
            Id: id,
            Name: name,
            Description: "Standard container vessel",
            Capacity: 5000,
            MaxNumberOfRows: 10,
            MaxNumberOfBays: 20,
            MaxNumberOfTiers: 8,
            Length: 300.0,
            Beam: 40.0,
            Draft: 15.0
        );
    }
}