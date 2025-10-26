using Application.Staff;
using Application.Staff.Dtos;
using Domain.Staff;
using Microsoft.AspNetCore.Mvc;
using Moq;
using WebApi.Controllers;
using Xunit;

namespace WebApi.Tests.Staff;

/// <summary>
/// Testes unitários para QualificationsController com service mockado.
/// </summary>
public class QualificationControllerTests
{
    private readonly Mock<QualificationService> _mockService;
    private readonly QualificationsController _controller;

    public QualificationControllerTests()
    {
        _mockService = new Mock<QualificationService>(MockBehavior.Strict, null!, null!);
        _controller = new QualificationsController(_mockService.Object);
    }

    [Fact]
    public async Task Create_ValidDto_ReturnsCreatedAtAction()
    {
        // Arrange
        var dto = new CreateQualificationDto("CODE", "Name");
        var created = new Qualification("CODE", "Name");
        _mockService.Setup(s => s.CreateQualificationAsync(It.IsAny<CreateQualificationDto>()))
            .ReturnsAsync(created);

        // Act
        var result = await _controller.Create(dto);

        // Assert
        var createdResult = Assert.IsType<CreatedAtActionResult>(result);
        Assert.Equal(nameof(QualificationsController.GetById), createdResult.ActionName);
        _mockService.Verify(s => s.CreateQualificationAsync(dto), Times.Once);
    }

    [Fact]
    public async Task Create_DuplicateCode_ReturnsConflict()
    {
        // Arrange
        var dto = new CreateQualificationDto("DUP", "Name");
        _mockService.Setup(s => s.CreateQualificationAsync(It.IsAny<CreateQualificationDto>()))
            .ThrowsAsync(new QualificationAlreadyExistsException("DUP"));

        // Act
        var result = await _controller.Create(dto);

        // Assert
        var conflictResult = Assert.IsType<ConflictObjectResult>(result);
        Assert.NotNull(conflictResult.Value);
    }

    [Fact]
    public async Task Create_ArgumentException_ReturnsBadRequest()
    {
        // Arrange
        var dto = new CreateQualificationDto("", "Name");
        _mockService.Setup(s => s.CreateQualificationAsync(It.IsAny<CreateQualificationDto>()))
            .ThrowsAsync(new ArgumentException("Code is required"));

        // Act
        var result = await _controller.Create(dto);

        // Assert
        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task Update_ValidDto_ReturnsOk()
    {
        // Arrange
        var id = Guid.NewGuid();
        var dto = new UpdateQualificationDto(id, "CODE", "Name");
        var updated = new Qualification("CODE", "Name");
        _mockService.Setup(s => s.UpdateQualificationAsync(It.IsAny<UpdateQualificationDto>()))
            .ReturnsAsync(updated);

        // Act
        var result = await _controller.Update(id, dto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);
        _mockService.Verify(s => s.UpdateQualificationAsync(dto), Times.Once);
    }

    [Fact]
    public async Task Update_IdMismatch_ReturnsBadRequest()
    {
        // Arrange
        var urlId = Guid.NewGuid();
        var dtoId = Guid.NewGuid();
        var dto = new UpdateQualificationDto(dtoId, "CODE", "Name");

        // Act
        var result = await _controller.Update(urlId, dto);

        // Assert
        Assert.IsType<BadRequestObjectResult>(result);
        _mockService.Verify(s => s.UpdateQualificationAsync(It.IsAny<UpdateQualificationDto>()), Times.Never);
    }

    [Fact]
    public async Task Update_NotFound_ReturnsNotFound()
    {
        // Arrange
        var id = Guid.NewGuid();
        var dto = new UpdateQualificationDto(id, "CODE", "Name");
        _mockService.Setup(s => s.UpdateQualificationAsync(It.IsAny<UpdateQualificationDto>()))
            .ThrowsAsync(new QualificationNotFoundException(id));

        // Act
        var result = await _controller.Update(id, dto);

        // Assert
        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task Update_DuplicateCode_ReturnsConflict()
    {
        // Arrange
        var id = Guid.NewGuid();
        var dto = new UpdateQualificationDto(id, "DUP", "Name");
        _mockService.Setup(s => s.UpdateQualificationAsync(It.IsAny<UpdateQualificationDto>()))
            .ThrowsAsync(new QualificationAlreadyExistsException("DUP"));

        // Act
        var result = await _controller.Update(id, dto);

        // Assert
        Assert.IsType<ConflictObjectResult>(result);
    }

    [Fact]
    public async Task Update_ArgumentException_ReturnsBadRequest()
    {
        // Arrange
        var id = Guid.NewGuid();
        var dto = new UpdateQualificationDto(id, "", "Name");
        _mockService.Setup(s => s.UpdateQualificationAsync(It.IsAny<UpdateQualificationDto>()))
            .ThrowsAsync(new ArgumentException("Code is required"));

        // Act
        var result = await _controller.Update(id, dto);

        // Assert
        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task Search_WithFilters_ReturnsOk()
    {
        // Arrange
        var qualifications = new List<Qualification>
        {
            new Qualification("CODE1", "Name1"),
            new Qualification("CODE2", "Name2")
        };
        _mockService.Setup(s => s.SearchQualificationsAsync(It.IsAny<string?>(), It.IsAny<string?>()))
            .ReturnsAsync(qualifications);

        // Act
        var result = await _controller.Search("CODE", null);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returnedList = Assert.IsAssignableFrom<List<Qualification>>(okResult.Value);
        Assert.Equal(2, returnedList.Count);
        _mockService.Verify(s => s.SearchQualificationsAsync("CODE", null), Times.Once);
    }

    [Fact]
    public async Task Search_NoFilters_ReturnsAll()
    {
        // Arrange
        var qualifications = new List<Qualification>
        {
            new Qualification("CODE1", "Name1"),
            new Qualification("CODE2", "Name2")
        };
        _mockService.Setup(s => s.SearchQualificationsAsync(null, null))
            .ReturnsAsync(qualifications);

        // Act
        var result = await _controller.Search(null, null);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returnedList = Assert.IsAssignableFrom<List<Qualification>>(okResult.Value);
        Assert.Equal(2, returnedList.Count);
    }

    [Fact]
    public async Task GetById_Exists_ReturnsOk()
    {
        // Arrange
        var id = Guid.NewGuid();
        var qualification = new Qualification("CODE", "Name");
        var qualifications = new List<Qualification> { qualification };
        _mockService.Setup(s => s.SearchQualificationsAsync(null, null))
            .ReturnsAsync(qualifications);

        // Act
        var result = await _controller.GetById(Guid.Parse(qualification.Id.AsString()));

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returned = Assert.IsType<Qualification>(okResult.Value);
        Assert.Equal("CODE", returned.Code);
    }

    [Fact]
    public async Task GetById_NotFound_ReturnsNotFound()
    {
        // Arrange
        var id = Guid.NewGuid();
        _mockService.Setup(s => s.SearchQualificationsAsync(null, null))
            .ReturnsAsync(new List<Qualification>());

        // Act
        var result = await _controller.GetById(id);

        // Assert
        Assert.IsType<NotFoundResult>(result.Result);
    }
}
