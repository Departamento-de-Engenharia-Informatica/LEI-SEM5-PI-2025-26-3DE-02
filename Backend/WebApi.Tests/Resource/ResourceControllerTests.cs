using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Resource;
using Application.Resource.Dtos;
using Domain.Common;
using Domain.Resource;
using Microsoft.AspNetCore.Mvc;
using Moq;
using WebApi.Controllers;
using Xunit;

namespace WebApi.Tests.Resource;

public class ResourceControllerTests
{
    private readonly Mock<IResourceService> _mockService;
    private readonly ResourceController _controller;

    public ResourceControllerTests()
    {
        _mockService = new Mock<IResourceService>();
        _controller = new ResourceController(_mockService.Object);
    }

    #region GetAllResources Tests

    [Fact]
    public async Task GetAllResources_ReturnsOk_WithListOfResources()
    {
        // Arrange
        var resources = new List<ResourceDto>
        {
            new ResourceDto(1, "CRANE001", "Main crane", ResourceKind.Crane_Fixed, "100 containers/hour", "Area A", ResourceStatus.Active, 30, new List<string>()),
            new ResourceDto(2, "TRUCK001", "Cargo truck", ResourceKind.Truck, "5 containers/trip, 40 km/h", "Area B", ResourceStatus.Active, 15, new List<string>())
        };
        _mockService.Setup(s => s.GetAllResources()).ReturnsAsync(resources);

        // Act
        var result = await _controller.GetAllResources();

        // Assert
        var actionResult = Assert.IsType<ActionResult<List<ResourceDto>>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var returnedResources = Assert.IsAssignableFrom<IEnumerable<ResourceDto>>(okResult.Value);
        Assert.Equal(2, ((List<ResourceDto>)returnedResources).Count);
    }

    [Fact]
    public async Task GetAllResources_ReturnsEmptyList_WhenNoResources()
    {
        // Arrange
        _mockService.Setup(s => s.GetAllResources()).ReturnsAsync(new List<ResourceDto>());

        // Act
        var result = await _controller.GetAllResources();

        // Assert
        var actionResult = Assert.IsType<ActionResult<List<ResourceDto>>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var returnedResources = Assert.IsAssignableFrom<IEnumerable<ResourceDto>>(okResult.Value);
        Assert.Empty(returnedResources);
    }

    #endregion

    #region GetResourceById Tests

    [Fact]
    public async Task GetResourceById_ReturnsOk_WhenResourceExists()
    {
        // Arrange
        var resourceDto = new ResourceDto(1, "CRANE001", "Main crane", ResourceKind.Crane_Fixed, "100 containers/hour", "Area A", ResourceStatus.Active, 30, new List<string> { "QUAL001" });
        _mockService.Setup(s => s.GetResourceById(1)).ReturnsAsync(resourceDto);

        // Act
        var result = await _controller.GetResourceById(1);

        // Assert
        var actionResult = Assert.IsType<ActionResult<ResourceDto>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var returnedResource = Assert.IsType<ResourceDto>(okResult.Value);
        Assert.Equal("CRANE001", returnedResource.Code);
        Assert.Equal("Main crane", returnedResource.Description);
    }

    [Fact]
    public async Task GetResourceById_PropagatesNotFoundException_WhenResourceNotFound()
    {
        // Arrange
        _mockService.Setup(s => s.GetResourceById(999)).ThrowsAsync(new NotFoundHttpException("Resource not found"));

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(async () => await _controller.GetResourceById(999));
    }

    #endregion

    #region SearchResources Tests

    [Fact]
    public async Task SearchResources_ReturnsOk_WithFilteredResults()
    {
        // Arrange
        var resources = new List<ResourceDto>
        {
            new ResourceDto(1, "CRANE001", "Harbor crane", ResourceKind.Crane_Fixed, "100 containers/hour", "Area A", ResourceStatus.Active, 30, new List<string>())
        };
        _mockService.Setup(s => s.SearchResources("CRANE", null, null, null, null)).ReturnsAsync(resources);

        // Act
        var result = await _controller.SearchResources("CRANE", null, null, null, null);

        // Assert
        var actionResult = Assert.IsType<ActionResult<List<ResourceDto>>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var returnedResources = Assert.IsAssignableFrom<IEnumerable<ResourceDto>>(okResult.Value);
        Assert.Single(returnedResources);
    }

    [Fact]
    public async Task SearchResources_ByKind_ReturnsFilteredResults()
    {
        // Arrange
        var resources = new List<ResourceDto>
        {
            new ResourceDto(1, "CRANE001", "Crane", ResourceKind.Crane_Fixed, "100 containers/hour", "Area A", ResourceStatus.Active, 30, new List<string>()),
            new ResourceDto(2, "CRANE002", "Another crane", ResourceKind.Crane_Mobile, "80 containers/hour", "Area B", ResourceStatus.Active, 25, new List<string>())
        };
        _mockService.Setup(s => s.SearchResources(null, null, ResourceKind.Crane_Fixed, null, null)).ReturnsAsync(new List<ResourceDto> { resources[0] });

        // Act
        var result = await _controller.SearchResources(null, null, ResourceKind.Crane_Fixed, null, null);

        // Assert
        var actionResult = Assert.IsType<ActionResult<List<ResourceDto>>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var returnedResources = Assert.IsAssignableFrom<IEnumerable<ResourceDto>>(okResult.Value);
        Assert.Single(returnedResources);
    }

    [Fact]
    public async Task SearchResources_ByStatus_ReturnsFilteredResults()
    {
        // Arrange
        var resources = new List<ResourceDto>
        {
            new ResourceDto(1, "CRANE001", "Active crane", ResourceKind.Crane_Fixed, "100 containers/hour", "Area A", ResourceStatus.Active, 30, new List<string>())
        };
        _mockService.Setup(s => s.SearchResources(null, null, null, ResourceStatus.Active, null)).ReturnsAsync(resources);

        // Act
        var result = await _controller.SearchResources(null, null, null, ResourceStatus.Active, null);

        // Assert
        var actionResult = Assert.IsType<ActionResult<List<ResourceDto>>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var returnedResources = Assert.IsAssignableFrom<IEnumerable<ResourceDto>>(okResult.Value);
        Assert.Single(returnedResources);
    }

    [Fact]
    public async Task SearchResources_ByAssignedArea_ReturnsFilteredResults()
    {
        // Arrange
        var resources = new List<ResourceDto>
        {
            new ResourceDto(1, "CRANE001", "Crane in Area A", ResourceKind.Crane_Fixed, "100 containers/hour", "Area A", ResourceStatus.Active, 30, new List<string>())
        };
        _mockService.Setup(s => s.SearchResources(null, null, null, null, "Area A")).ReturnsAsync(resources);

        // Act
        var result = await _controller.SearchResources(null, null, null, null, "Area A");

        // Assert
        var actionResult = Assert.IsType<ActionResult<List<ResourceDto>>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var returnedResources = Assert.IsAssignableFrom<IEnumerable<ResourceDto>>(okResult.Value);
        Assert.Single(returnedResources);
    }

    [Fact]
    public async Task SearchResources_WithMultipleFilters_ReturnsFilteredResults()
    {
        // Arrange
        var resources = new List<ResourceDto>
        {
            new ResourceDto(1, "CRANE001", "Active crane in Area A", ResourceKind.Crane_Fixed, "100 containers/hour", "Area A", ResourceStatus.Active, 30, new List<string>())
        };
        _mockService.Setup(s => s.SearchResources(null, null, ResourceKind.Crane_Fixed, ResourceStatus.Active, "Area A")).ReturnsAsync(resources);

        // Act
        var result = await _controller.SearchResources(null, null, ResourceKind.Crane_Fixed, ResourceStatus.Active, "Area A");

        // Assert
        var actionResult = Assert.IsType<ActionResult<List<ResourceDto>>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var returnedResources = Assert.IsAssignableFrom<IEnumerable<ResourceDto>>(okResult.Value);
        Assert.Single(returnedResources);
    }

    [Fact]
    public async Task SearchResources_ReturnsEmptyList_WhenNoMatches()
    {
        // Arrange
        _mockService.Setup(s => s.SearchResources("NONEXISTENT", null, null, null, null)).ReturnsAsync(new List<ResourceDto>());

        // Act
        var result = await _controller.SearchResources("NONEXISTENT", null, null, null, null);

        // Assert
        var actionResult = Assert.IsType<ActionResult<List<ResourceDto>>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var returnedResources = Assert.IsAssignableFrom<IEnumerable<ResourceDto>>(okResult.Value);
        Assert.Empty(returnedResources);
    }

    #endregion

    #region CreateResource Tests

    [Fact]
    public async Task CreateResource_ReturnsCreated_WhenValid()
    {
        // Arrange
        var createDto = new CreateResourceDto(
            Code: "CRANE001",
            Description: "Main harbor crane",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: new List<string> { "QUAL001" },
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );

        var createdResource = new ResourceDto(1, "CRANE001", "Main harbor crane", ResourceKind.Crane_Fixed, "100 containers/hour", "Area A", ResourceStatus.Active, 30, new List<string> { "QUAL001" });
        _mockService.Setup(s => s.CreateResource(It.IsAny<CreateResourceDto>())).ReturnsAsync(createdResource);

        // Act
        var result = await _controller.CreateResource(createDto);

        // Assert
        var actionResult = Assert.IsType<ActionResult<ResourceDto>>(result);
        var createdResult = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
        Assert.Equal(nameof(ResourceController.GetResourceById), createdResult.ActionName);
        Assert.Equal(1, ((ResourceDto)createdResult.Value!).Id);
    }

    [Fact]
    public async Task CreateResource_PropagatesConflictException_WhenDuplicateCode()
    {
        // Arrange
        var createDto = new CreateResourceDto(
            Code: "CRANE001",
            Description: "Duplicate crane",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );
        _mockService.Setup(s => s.CreateResource(It.IsAny<CreateResourceDto>())).ThrowsAsync(new ConflictHttpException("Resource with code 'CRANE001' already exists"));

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(async () => await _controller.CreateResource(createDto));
    }

    [Fact]
    public async Task CreateResource_PropagatesBadRequestException_WhenInvalidCapacity()
    {
        // Arrange
        var createDto = new CreateResourceDto(
            Code: "CRANE001",
            Description: "Invalid crane",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: null, // Missing required field
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );
        _mockService.Setup(s => s.CreateResource(It.IsAny<CreateResourceDto>())).ThrowsAsync(new BadRequestHttpException("ContainersPerHour is required for crane resources"));

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestHttpException>(async () => await _controller.CreateResource(createDto));
    }

    #endregion

    #region UpdateResource Tests

    [Fact]
    public async Task UpdateResource_ReturnsOk_WhenSuccess()
    {
        // Arrange
        var updateDto = new UpdateResourceDto(
            Description: "Updated description",
            Kind: ResourceKind.Crane_Mobile,
            AssignedArea: "Area B",
            SetupTimeMinutes: 45,
            RequiredQualificationCodes: new List<string> { "QUAL002" },
            ContainersPerHour: 150,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );

        var updatedResource = new ResourceDto(1, "CRANE001", "Updated description", ResourceKind.Crane_Mobile, "150 containers/hour", "Area B", ResourceStatus.Active, 45, new List<string> { "QUAL002" });
        _mockService.Setup(s => s.UpdateResource(1, It.IsAny<UpdateResourceDto>())).ReturnsAsync(updatedResource);

        // Act
        var result = await _controller.UpdateResource(1, updateDto);

        // Assert
        var actionResult = Assert.IsType<ActionResult<ResourceDto>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var returnedResource = Assert.IsType<ResourceDto>(okResult.Value);
        Assert.Equal("Updated description", returnedResource.Description);
    }

    [Fact]
    public async Task UpdateResource_PropagatesNotFoundException_WhenResourceNotFound()
    {
        // Arrange
        var updateDto = new UpdateResourceDto(
            Description: "Updated description",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );
        _mockService.Setup(s => s.UpdateResource(999, It.IsAny<UpdateResourceDto>())).ThrowsAsync(new NotFoundHttpException("Resource not found"));

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(async () => await _controller.UpdateResource(999, updateDto));
    }

    #endregion

    #region UpdateResourceStatus Tests

    [Fact]
    public async Task UpdateResourceStatus_ReturnsNoContent_WhenSuccess()
    {
        // Arrange
        var statusDto = new UpdateResourceStatusDto(ResourceStatus.Inactive);
        _mockService.Setup(s => s.UpdateResourceStatus(1, It.IsAny<UpdateResourceStatusDto>())).Returns(Task.CompletedTask);

        // Act
        var result = await _controller.UpdateResourceStatus(1, statusDto);

        // Assert
        Assert.IsType<NoContentResult>(result);
    }

    [Fact]
    public async Task UpdateResourceStatus_PropagatesNotFoundException_WhenResourceNotFound()
    {
        // Arrange
        var statusDto = new UpdateResourceStatusDto(ResourceStatus.Inactive);
        _mockService.Setup(s => s.UpdateResourceStatus(999, It.IsAny<UpdateResourceStatusDto>())).ThrowsAsync(new NotFoundHttpException("Resource not found"));

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(async () => await _controller.UpdateResourceStatus(999, statusDto));
    }

    [Fact]
    public async Task UpdateResourceStatus_ToUnderMaintenance_ReturnsNoContent()
    {
        // Arrange
        var statusDto = new UpdateResourceStatusDto(ResourceStatus.UnderMaintenance);
        _mockService.Setup(s => s.UpdateResourceStatus(1, It.IsAny<UpdateResourceStatusDto>())).Returns(Task.CompletedTask);

        // Act
        var result = await _controller.UpdateResourceStatus(1, statusDto);

        // Assert
        Assert.IsType<NoContentResult>(result);
    }

    [Fact]
    public async Task UpdateResourceStatus_ToActive_ReturnsNoContent()
    {
        // Arrange
        var statusDto = new UpdateResourceStatusDto(ResourceStatus.Active);
        _mockService.Setup(s => s.UpdateResourceStatus(1, It.IsAny<UpdateResourceStatusDto>())).Returns(Task.CompletedTask);

        // Act
        var result = await _controller.UpdateResourceStatus(1, statusDto);

        // Assert
        Assert.IsType<NoContentResult>(result);
    }

    #endregion
}
