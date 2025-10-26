using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.StorageArea;
using Application.StorageArea.Dtos;
using Domain.Common;
using Domain.StorageArea;
using Microsoft.AspNetCore.Mvc;
using Moq;
using WebApi.Controllers;
using Xunit;

namespace WebApi.Tests.StorageArea;

public class StorageAreaControllerTests
{
    private readonly Mock<IStorageAreaService> _mockService;
    private readonly StorageAreaController _controller;

    public StorageAreaControllerTests()
    {
        _mockService = new Mock<IStorageAreaService>();
        _controller = new StorageAreaController(_mockService.Object);
    }

    [Fact]
    public async Task Register_ReturnsCreated_WhenValid()
    {
        var dto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Ctrl Yard",
            MaxCapacityTEU = 1000,
            CurrentOccupancyTEU = 100,
            ServesAllDocks = true
        };

        var created = new Domain.StorageArea.StorageArea(StorageAreaType.YARD, dto.Location, dto.MaxCapacityTEU, dto.CurrentOccupancyTEU, dto.ServesAllDocks);

        _mockService.Setup(s => s.RegisterStorageArea(It.IsAny<CreateStorageAreaDto>())).ReturnsAsync(created);

    var result = await _controller.RegisterStorageArea(dto);
    var actionResult = Assert.IsType<ActionResult<Domain.StorageArea.StorageArea>>(result);
    var createdResult = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
    Assert.Equal(nameof(StorageAreaController.GetStorageAreaById), createdResult.ActionName);
    }

    [Fact]
    public async Task Register_ReturnsBadRequest_WhenModelStateInvalid()
    {
        _controller.ModelState.AddModelError("Location", "Required");
        var dto = new CreateStorageAreaDto { Type = StorageAreaType.YARD, Location = "", MaxCapacityTEU = 1, CurrentOccupancyTEU = 0 };

    var result = await _controller.RegisterStorageArea(dto);
    var actionResult = Assert.IsType<ActionResult<Domain.StorageArea.StorageArea>>(result);
    Assert.IsType<BadRequestObjectResult>(actionResult.Result);
    }

    [Fact]
    public async Task Update_ReturnsOk_WhenSuccess()
    {
        var id = Guid.NewGuid();
        var dto = new UpdateStorageAreaDto { Type = StorageAreaType.WAREHOUSE, Location = "Updated", MaxCapacityTEU = 200, CurrentOccupancyTEU = 10, ServesAllDocks = true };

        _mockService.Setup(s => s.UpdateStorageArea(It.IsAny<Guid>(), It.IsAny<UpdateStorageAreaDto>())).Returns(Task.CompletedTask);

    var result = await _controller.UpdateStorageArea(id, dto);
    var ok = Assert.IsType<OkObjectResult>(result);
    Assert.NotNull(ok);
    }

    [Fact]
    public async Task Update_ReturnsNotFound_WhenServiceThrowsNotFound()
    {
        var id = Guid.NewGuid();
        var dto = new UpdateStorageAreaDto { Type = StorageAreaType.WAREHOUSE, Location = "X", MaxCapacityTEU = 100, CurrentOccupancyTEU = 10, ServesAllDocks = true };
        _mockService.Setup(s => s.UpdateStorageArea(It.IsAny<Guid>(), It.IsAny<UpdateStorageAreaDto>())).ThrowsAsync(new NotFoundHttpException("Storage area not found"));

    await Assert.ThrowsAsync<NotFoundHttpException>(async () => await _controller.UpdateStorageArea(id, dto));
    }

    [Fact]
    public async Task Register_ReturnsBadRequest_WhenServiceThrowsBadRequest()
    {
        var dto = new CreateStorageAreaDto { Type = StorageAreaType.YARD, Location = "Bad", MaxCapacityTEU = 1, CurrentOccupancyTEU = 0 };
        _mockService.Setup(s => s.RegisterStorageArea(It.IsAny<CreateStorageAreaDto>())).ThrowsAsync(new BadRequestHttpException("Invalid"));

    var result = await _controller.RegisterStorageArea(dto);
    var actionResult = Assert.IsType<ActionResult<Domain.StorageArea.StorageArea>>(result);
    Assert.IsType<BadRequestObjectResult>(actionResult.Result);
    }

    [Fact]
    public async Task GetById_ReturnsOk_WhenFound()
    {
        var id = Guid.NewGuid();
        var area = new Domain.StorageArea.StorageArea(StorageAreaType.YARD, "Found", 100, 10, true);
        _mockService.Setup(s => s.GetStorageAreaById(It.IsAny<Guid>())).ReturnsAsync(area);

    var result = await _controller.GetStorageAreaById(id);
    var actionResult = Assert.IsType<ActionResult<Domain.StorageArea.StorageArea>>(result);
    var ok = Assert.IsType<OkObjectResult>(actionResult.Result);
    var dto = Assert.IsType<Domain.StorageArea.StorageArea>(ok.Value);
    Assert.Equal("Found", dto.Location);
    }

    [Fact]
    public async Task GetById_PropagatesNotFound_WhenServiceThrowsNotFound()
    {
        var id = Guid.NewGuid();
        _mockService.Setup(s => s.GetStorageAreaById(It.IsAny<Guid>())).ThrowsAsync(new NotFoundHttpException("Storage area not found"));

    await Assert.ThrowsAsync<NotFoundHttpException>(async () => await _controller.GetStorageAreaById(id));
    }

    [Fact]
    public async Task Search_ReturnsOk_WithDtos()
    {
        var area = new Domain.StorageArea.StorageArea(StorageAreaType.YARD, "Filtered", 200, 20, true);
        _mockService.Setup(s => s.SearchStorageAreas(It.IsAny<string?>(), It.IsAny<StorageAreaType?>())).ReturnsAsync(new List<Domain.StorageArea.StorageArea> { area });

    var result = await _controller.GetAllStorageAreas("Filtered", null);
    var actionResult = Assert.IsType<ActionResult<List<Domain.StorageArea.StorageArea>>>(result);
    var ok = Assert.IsType<OkObjectResult>(actionResult.Result);
    var list = Assert.IsAssignableFrom<IEnumerable<Domain.StorageArea.StorageArea>>(ok.Value);
    Assert.Single(list);
    }

    [Fact]
    public async Task GetAll_ReturnsOk_List()
    {
        var area = new Domain.StorageArea.StorageArea(StorageAreaType.YARD, "All", 300, 30, true);
        _mockService.Setup(s => s.GetAllStorageAreas()).ReturnsAsync(new List<Domain.StorageArea.StorageArea> { area });

    var result = await _controller.GetAllStorageAreas(null, null);
    var actionResult = Assert.IsType<ActionResult<List<Domain.StorageArea.StorageArea>>>(result);
    var ok = Assert.IsType<OkObjectResult>(actionResult.Result);
    var list = Assert.IsAssignableFrom<IEnumerable<Domain.StorageArea.StorageArea>>(ok.Value);
    Assert.Single(list);
    }
}
