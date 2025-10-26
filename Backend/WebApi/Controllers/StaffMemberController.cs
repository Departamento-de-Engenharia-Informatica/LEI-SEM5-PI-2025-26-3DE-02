using Application.Staff;
using Application.Staff.Dtos;
// Mapping inlined — removed dependency on Application.Staff.Mappers
using Domain.Staff;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Controllers;

/// <summary>
/// Controller HTTP para operações de StaffMember (endpoints REST).
/// Tradução leve entre DTOs e o serviço de aplicação.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class StaffMemberController(IStaffMemberService service) : ControllerBase
{
    /// <summary>
    /// Endpoint POST para registar um novo StaffMember.
    /// Aceita um <see cref="CreateStaffMemberDto"/> e retorna 201 com o recurso criado.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Register([FromBody] CreateStaffMemberDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        // Validate and convert incoming DTO fields to domain value objects here so
        // malformed inputs produce a clean 400 Bad Request instead of an exception
        // bubbling up to the global middleware (which logs stack traces).
        try
        {
            var typedId = new Domain.Staff.StaffMemberId(dto.Id);
            var email = new Domain.Shared.Email(dto.Email);
            var phone = new Domain.Shared.Phone(dto.Phone);
            var operationalWindow = new Domain.Staff.OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour);

            var staff = await service.RegisterStaffMemberAsync(
                typedId,
                dto.ShortName,
                email,
                phone,
                dto.Qualifications ?? new List<string>(),
                operationalWindow
            );

            var response = new Application.Staff.Dtos.StaffMemberResponseDto(
                staff?.Id ?? string.Empty,
                staff?.ShortName ?? string.Empty,
                staff?.Email?.ToString() ?? string.Empty,
                staff?.Phone?.ToString() ?? string.Empty,
                staff?.Qualifications ?? new List<string>(),
                staff?.OperationalWindow?.DaysOfWeek ?? new List<DayOfWeek>(),
                staff?.OperationalWindow?.StartHour ?? TimeSpan.Zero,
                staff?.OperationalWindow?.EndHour ?? TimeSpan.Zero,
                staff?.Status ?? Domain.Staff.StaffStatus.INACTIVE,
                staff?.CreatedAt ?? DateTime.MinValue,
                staff?.UpdatedAt ?? DateTime.MinValue
            );

            return CreatedAtAction(nameof(GetById), new { id = staff?.Id }, response);
        }
        catch (ArgumentException ex)
        {
            // Bad format for id/email/phone/operational window — return 400 without
            // bubbling a full exception to the global handler (avoids error-level logs)
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>
    /// Endpoint PUT para actualizar um StaffMember existente pelo id de rota.
    /// </summary>
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateStaffMemberDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var typedId = new Domain.Staff.StaffMemberId(id);
        var staff = await service.UpdateStaffMemberAsync(
            typedId,
            dto.ShortName,
            new Domain.Shared.Email(dto.Email),
            new Domain.Shared.Phone(dto.Phone),
            dto.Qualifications ?? new List<string>(),
            new Domain.Staff.OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour)
        );
        var response = new Application.Staff.Dtos.StaffMemberResponseDto(
            staff?.Id ?? string.Empty,
            staff?.ShortName ?? string.Empty,
            staff?.Email?.ToString() ?? string.Empty,
            staff?.Phone?.ToString() ?? string.Empty,
            staff?.Qualifications ?? new List<string>(),
            staff?.OperationalWindow?.DaysOfWeek ?? new List<DayOfWeek>(),
            staff?.OperationalWindow?.StartHour ?? TimeSpan.Zero,
            staff?.OperationalWindow?.EndHour ?? TimeSpan.Zero,
            staff?.Status ?? Domain.Staff.StaffStatus.INACTIVE,
            staff?.CreatedAt ?? DateTime.MinValue,
            staff?.UpdatedAt ?? DateTime.MinValue
        );

        return Ok(response);
    }

    /// <summary>
    /// Endpoint PATCH para desativar um StaffMember.
    /// </summary>
    [HttpPatch("{id}/deactivate")]
    public async Task<IActionResult> Deactivate(string id)
    {
        var typedId = new Domain.Staff.StaffMemberId(id);
        await service.DeactivateStaffMemberAsync(typedId);
        return Ok();
    }

    /// <summary>
    /// Endpoint PATCH para reativar um StaffMember previamente desativado.
    /// </summary>
    [HttpPatch("{id}/reactivate")]
    public async Task<IActionResult> Reactivate(string id)
    {
        var typedId = new Domain.Staff.StaffMemberId(id);
        await service.ReactivateStaffMemberAsync(typedId);
        return Ok();
    }

    /// <summary>
    /// Endpoint GET para obter um StaffMember por id.
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var typedId = new Domain.Staff.StaffMemberId(id);
        var staff = await service.GetStaffMemberByIdAsync(typedId);
        if (staff == null) return NotFound();

        var dto = new Application.Staff.Dtos.StaffMemberResponseDto(
            staff.Id ?? string.Empty,
            staff.ShortName ?? string.Empty,
            staff.Email?.ToString() ?? string.Empty,
            staff.Phone?.ToString() ?? string.Empty,
            staff.Qualifications ?? new List<string>(),
            staff.OperationalWindow?.DaysOfWeek ?? new List<DayOfWeek>(),
            staff.OperationalWindow?.StartHour ?? TimeSpan.Zero,
            staff.OperationalWindow?.EndHour ?? TimeSpan.Zero,
            staff.Status,
            staff.CreatedAt,
            staff.UpdatedAt
        );

        return Ok(dto);
    }

    /// <summary>
    /// Endpoint GET de pesquisa de StaffMembers; suporta filtros querystring (id, name, status).
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> Search(
        [FromQuery] string? id = null, 
        [FromQuery] string? name = null,
        [FromQuery] StaffStatus? status = null)
    {
    var filter = new StaffMemberFilter { Id = id is null ? null : new Domain.Staff.StaffMemberId(id), Name = name, Status = status };
        var result = await service.SearchStaffMembersAsync(filter);
        var dtos = result.Select(s => new Application.Staff.Dtos.StaffMemberResponseDto(
            s.Id ?? string.Empty,
            s.ShortName ?? string.Empty,
            s.Email?.ToString() ?? string.Empty,
            s.Phone?.ToString() ?? string.Empty,
            s.Qualifications ?? new List<string>(),
            s.OperationalWindow?.DaysOfWeek ?? new List<DayOfWeek>(),
            s.OperationalWindow?.StartHour ?? TimeSpan.Zero,
            s.OperationalWindow?.EndHour ?? TimeSpan.Zero,
            s.Status,
            s.CreatedAt,
            s.UpdatedAt
        ));
        return Ok(dtos);
    }
}

// Request DTOs moved to Application.Staff.Dtos