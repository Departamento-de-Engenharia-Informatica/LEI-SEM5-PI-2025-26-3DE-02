using Application.Staff;
using Application.Staff.Dtos;
using Domain.Staff;
using Microsoft.AspNetCore.Mvc;
using WebApi.Filters;

namespace WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class QualificationsController : ControllerBase
{
    private readonly QualificationService _service;
    public QualificationsController(QualificationService service)
    {
        _service = service;
    }

    [HttpPost]
    [AuthorizeRole("Administrator", "LogisticsOperator")]
    public async Task<IActionResult> Create([FromBody] CreateQualificationDto cmd)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        try
        {
            var qualification = await _service.CreateQualificationAsync(cmd);
            return CreatedAtAction(nameof(GetById), new { id = System.Guid.Parse(qualification.Id.AsString()) }, qualification);
        }
        catch (QualificationAlreadyExistsException ex)
        {
            return Conflict(new { error = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPut("{id}")]
    [AuthorizeRole("Administrator", "LogisticsOperator")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateQualificationDto cmd)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        if (id != cmd.Id)
            return BadRequest(new { error = "Id mismatch." });
        try
        {
            var qualification = await _service.UpdateQualificationAsync(cmd);
            return Ok(qualification);
        }
        catch (QualificationNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (QualificationAlreadyExistsException ex)
        {
            return Conflict(new { error = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpGet]
    public async Task<ActionResult<List<Qualification>>> Search([FromQuery] string? code = null, [FromQuery] string? name = null)
    {
        var result = await _service.SearchQualificationsAsync(code, name);
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Qualification>> GetById(Guid id)
    {
    var result = await _service.SearchQualificationsAsync(null, null);
    var qualification = result.Find(q => q.Id.Equals(new QualificationId(id)));
        if (qualification == null)
            return NotFound();
        return Ok(qualification);
    }
}