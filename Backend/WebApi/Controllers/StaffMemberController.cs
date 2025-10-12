using Application.Staff;
using Application.Staff.Dtos;
using Application.Staff.Mappers;
using Domain.Staff;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StaffMemberController(StaffMemberService service) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Register([FromBody] CreateStaffMemberDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var staff = await service.RegisterStaffMemberAsync(dto);

        var response = StaffMemberMapper.ToResponseDto(staff);
        return CreatedAtAction(nameof(GetById), new { id = staff.Id }, response);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateStaffMemberDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var staff = await service.UpdateStaffMemberAsync(id, dto);
        var response = StaffMemberMapper.ToResponseDto(staff);
        return Ok(response);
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
        return Ok(StaffMemberMapper.ToResponseDto(staff));
    }

    [HttpGet]
    public async Task<IActionResult> Search(
        [FromQuery] string? id = null, 
        [FromQuery] string? name = null,
        [FromQuery] StaffStatus? status = null)
    {
        var filter = new StaffMemberFilter { Id = id, Name = name, Status = status };
        var result = await service.SearchStaffMembersAsync(filter);
        var dtos = result.Select(StaffMemberMapper.ToResponseDto);
        return Ok(dtos);
    }
}

// Request DTOs moved to Application.Staff.Dtos