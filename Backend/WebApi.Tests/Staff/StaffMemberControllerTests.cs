using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Staff;
using Application.Staff.Dtos;
using Domain.Shared;
using Domain.Staff;
using Domain.Common;
using Microsoft.AspNetCore.Mvc;
using Moq;
using WebApi.Controllers;
using Xunit;

namespace WebApi.Tests.Staff;

public class StaffMemberControllerTests
{
    private readonly Mock<IStaffMemberService> _mockService;
    private readonly StaffMemberController _controller;

    public StaffMemberControllerTests()
    {
        _mockService = new Mock<IStaffMemberService>();
        _controller = new StaffMemberController(_mockService.Object);
    }

    [Fact]
    public async Task Register_ReturnsCreated_WhenValid()
    {
        // Arrange
        var dto = new CreateStaffMemberDto(
            Id: "SM-C-001",
            ShortName: "Ctrl User",
            Email: "ctrl@example.com",
            Phone: "+351700000100",
            Qualifications: new List<string> { "CRANE_OPERATOR" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Monday },
            StartHour: new TimeSpan(8,0,0),
            EndHour: new TimeSpan(17,0,0)
        );

        var created = new StaffMember(new StaffMemberId(dto.Id), dto.ShortName, new Email(dto.Email), new Phone(dto.Phone), dto.Qualifications, new OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour));

        _mockService.Setup(s => s.RegisterStaffMemberAsync(It.IsAny<StaffMemberId>(), It.IsAny<string>(), It.IsAny<Email>(), It.IsAny<Phone>(), It.IsAny<List<string>>(), It.IsAny<OperationalWindow>()))
            .ReturnsAsync(created);

        // Act
        var result = await _controller.Register(dto);

        // Assert
        var createdResult = Assert.IsType<CreatedAtActionResult>(result);
        Assert.Equal(nameof(StaffMemberController.GetById), createdResult.ActionName);
    }

    [Fact]
    public async Task Register_ReturnsBadRequest_WhenModelStateInvalid()
    {
        // Arrange
        _controller.ModelState.AddModelError("Email", "Required");
        var dto = new CreateStaffMemberDto("SM-C-002", "Bad", "x", "+351700000101", new List<string>(), new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0));

        // Act
        var result = await _controller.Register(dto);

        // Assert
        var bad = Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task Update_ReturnsOk_WhenSuccess()
    {
        // Arrange
        var id = "SM-UP-001";
        var dto = new UpdateStaffMemberDto(
            ShortName: "Updated",
            Email: "upd@example.com",
            Phone: "+351700000102",
            Qualifications: new List<string> { "CRANE_OPERATOR" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Monday },
            StartHour: new TimeSpan(8,0,0),
            EndHour: new TimeSpan(16,0,0)
        );

        var updated = new StaffMember(new StaffMemberId(id), dto.ShortName, new Email(dto.Email), new Phone(dto.Phone), dto.Qualifications, new OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour));
        _mockService.Setup(s => s.UpdateStaffMemberAsync(It.IsAny<StaffMemberId>(), It.IsAny<string>(), It.IsAny<Email>(), It.IsAny<Phone>(), It.IsAny<List<string>>(), It.IsAny<OperationalWindow>()))
            .ReturnsAsync(updated);

        // Act
        var result = await _controller.Update(id, dto);

        // Assert
        var ok = Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task Update_ThrowsNotFound_WhenServiceThrowsNotFound()
    {
        // Arrange
        var id = "SM-UP-NF";
        var dto = new UpdateStaffMemberDto("No", "no@example.com", "+351700000103", new List<string>(), new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0));
        _mockService.Setup(s => s.UpdateStaffMemberAsync(It.IsAny<StaffMemberId>(), It.IsAny<string>(), It.IsAny<Email>(), It.IsAny<Phone>(), It.IsAny<List<string>>(), It.IsAny<OperationalWindow>()))
            .ThrowsAsync(new NotFoundHttpException("Staff member not found"));

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(async () => await _controller.Update(id, dto));
    }

    [Fact]
    public async Task Deactivate_ReturnsOk_WhenSuccess()
    {
        // Arrange
        var id = "SM-DA-001";
        _mockService.Setup(s => s.DeactivateStaffMemberAsync(It.IsAny<StaffMemberId>())).Returns(Task.CompletedTask);

        // Act
        var result = await _controller.Deactivate(id);

        // Assert
        Assert.IsType<OkResult>(result);
    }

    [Fact]
    public async Task Reactivate_ReturnsOk_WhenSuccess()
    {
        var id = "SM-RA-001";
        _mockService.Setup(s => s.ReactivateStaffMemberAsync(It.IsAny<StaffMemberId>())).Returns(Task.CompletedTask);

        var result = await _controller.Reactivate(id);

        Assert.IsType<OkResult>(result);
    }

    [Fact]
    public async Task Register_ThrowsConflict_WhenServiceThrowsConflict()
    {
        var dto = new CreateStaffMemberDto("SM-C-010", "Dup", "dup@example.com", "+351700000110", new List<string>(), new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0));
        _mockService.Setup(s => s.RegisterStaffMemberAsync(It.IsAny<StaffMemberId>(), It.IsAny<string>(), It.IsAny<Email>(), It.IsAny<Phone>(), It.IsAny<List<string>>(), It.IsAny<OperationalWindow>()))
            .ThrowsAsync(new ConflictHttpException("Duplicate mecanographic number"));

        await Assert.ThrowsAsync<ConflictHttpException>(async () => await _controller.Register(dto));
    }

    [Fact]
    public async Task Register_ReturnsBadRequest_WhenArgumentExceptionThrown()
    {
        var dto = new CreateStaffMemberDto("SM-C-011", "Bad", "bad@example.com", "+351700000111", new List<string>(), new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0));
        _mockService.Setup(s => s.RegisterStaffMemberAsync(It.IsAny<StaffMemberId>(), It.IsAny<string>(), It.IsAny<Email>(), It.IsAny<Phone>(), It.IsAny<List<string>>(), It.IsAny<OperationalWindow>()))
            .ThrowsAsync(new ArgumentException("Invalid input"));

        var result = await _controller.Register(dto);
        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task Search_ReturnsOk_WithDtos()
    {
        // Arrange: service returns a list of domain StaffMember entities
        var member = new StaffMember(new StaffMemberId("SM-S-001"), "Searched", new Email("s@example.com"), new Phone("+351700000120"), new List<string>{ "CRANE_OPERATOR" }, new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0)));
        _mockService.Setup(s => s.SearchStaffMembersAsync(It.IsAny<StaffMemberFilter>()))
            .ReturnsAsync(new List<StaffMember> { member });

        // Act
        var result = await _controller.Search();

        // Assert
        var ok = Assert.IsType<OkObjectResult>(result);
        var list = Assert.IsAssignableFrom<IEnumerable<Application.Staff.Dtos.StaffMemberResponseDto>>(ok.Value);
        Assert.Single(list);
    }

    [Fact]
    public async Task GetById_ReturnsOk_WhenFound()
    {
        var id = "SM-G-001";
        var member = new StaffMember(new StaffMemberId(id), "Found", new Email("f@example.com"), new Phone("+351700000130"), new List<string>{ "CRANE_OPERATOR" }, new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0)));
        _mockService.Setup(s => s.GetStaffMemberByIdAsync(It.IsAny<StaffMemberId>())).ReturnsAsync(member);

        var result = await _controller.GetById(id);

        var ok = Assert.IsType<OkObjectResult>(result);
        var dto = Assert.IsType<Application.Staff.Dtos.StaffMemberResponseDto>(ok.Value);
        Assert.Equal("Found", dto.ShortName);
    }

    [Fact]
    public async Task GetById_ReturnsNotFound_WhenMissing()
    {
        _mockService.Setup(s => s.GetStaffMemberByIdAsync(It.IsAny<StaffMemberId>())).ReturnsAsync((StaffMember?)null);

        var result = await _controller.GetById("non-existent");

        Assert.IsType<NotFoundResult>(result);
    }

    [Fact]
    public async Task Update_ReturnsOk_WithDtoContent()
    {
        var id = "SM-UP-002";
        var dto = new UpdateStaffMemberDto("Tester", "tester@example.com", "+351700000140", new List<string>{ "CRANE_OPERATOR" }, new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(16,0,0));
        var updated = new StaffMember(new StaffMemberId(id), dto.ShortName, new Email(dto.Email), new Phone(dto.Phone), dto.Qualifications, new OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour));
        _mockService.Setup(s => s.UpdateStaffMemberAsync(It.IsAny<StaffMemberId>(), It.IsAny<string>(), It.IsAny<Email>(), It.IsAny<Phone>(), It.IsAny<List<string>>(), It.IsAny<OperationalWindow>()))
            .ReturnsAsync(updated);

        var result = await _controller.Update(id, dto);

        var ok = Assert.IsType<OkObjectResult>(result);
        var returned = Assert.IsType<Application.Staff.Dtos.StaffMemberResponseDto>(ok.Value);
        Assert.Equal(dto.ShortName, returned.ShortName);
        Assert.Equal(dto.Email, returned.Email);
    }

    [Fact]
    public async Task Search_WithFilters_ReturnsOk()
    {
        var member = new StaffMember(new StaffMemberId("SM-S-002"), "Filtered", new Email("f2@example.com"), new Phone("+351700000121"), new List<string>{ "CRANE_OPERATOR" }, new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0)));
        _mockService.Setup(s => s.SearchStaffMembersAsync(It.IsAny<StaffMemberFilter>())).ReturnsAsync(new List<StaffMember>{ member });

        var result = await _controller.Search(id: "SM-S-002", name: "Filtered", status: null);

        var ok = Assert.IsType<OkObjectResult>(result);
        var list = Assert.IsAssignableFrom<IEnumerable<Application.Staff.Dtos.StaffMemberResponseDto>>(ok.Value);
        Assert.Single(list);
    }
}
