using Application.Staff;
using Domain.Staff;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StaffMemberController(StaffMemberService service) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Register([FromBody] Application.Staff.Dtos.CreateStaffMemberDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var staff = await service.RegisterStaffMemberAsync(
            dto.Id,
            dto.ShortName,
            new Email(dto.Email),
            new Phone(dto.Phone),
            new List<string>(), // No qualifications for now
            new OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour));

        return CreatedAtAction(nameof(GetById), new { id = staff.Id }, staff);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] Application.Staff.Dtos.UpdateStaffMemberDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var staff = await service.UpdateStaffMemberAsync(
            id,
            dto.ShortName,
            new Email(dto.Email),
            new Phone(dto.Phone),
            new List<string>(), // No qualifications for now
            new OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour));

        return Ok(staff);
    }

    [HttpPatch("{id}/deactivate")]
    public async Task<IActionResult> Deactivate(string id)
    {
        await service.DeactivateStaffMemberAsync(id);
        return Ok();
    }

    [HttpPatch("{id}/reactivate")]
    public async Task<IActionResult> Reactivate(string id)
    {
        await service.ReactivateStaffMemberAsync(id);
        return Ok();
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var staff = await service.GetStaffMemberByIdAsync(id);
        if (staff == null) return NotFound();
        return Ok(staff);
    }

    [HttpGet]
    public async Task<IActionResult> Search(
        [FromQuery] string? id = null, 
        [FromQuery] string? name = null,
        [FromQuery] StaffStatus? status = null)
    {
        var filter = new StaffMemberFilter { Id = id, Name = name, Status = status };
        var result = await service.SearchStaffMembersAsync(filter);
        return Ok(result);
    }
}

// Request DTOs moved to Application.Staff.Dtos