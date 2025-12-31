using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Oem.Application.Contracts.Requests;
using Oem.Application.Contracts.Services;

namespace Oem.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OperationPlansController : ControllerBase
{
    private readonly IOperationPlanService _service;

    public OperationPlansController(IOperationPlanService service)
    {
        _service = service;
    }

    [HttpPost("generate")]
    public async Task<IActionResult> Generate([FromBody] GenerateOperationPlansRequest request, CancellationToken cancellationToken)
    {
        var enrichedRequest = request with
        {
            RequestedByUserId = GetUserId(),
            RequestedByName = GetUserName()
        };

        var plans = await _service.GenerateAsync(enrichedRequest, cancellationToken);
        return Ok(plans);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateOperationPlanRequest request, CancellationToken cancellationToken)
    {
        var enrichedRequest = request with
        {
            CreatedByUserId = GetUserId(),
            CreatedByName = GetUserName()
        };

        var plan = await _service.CreateAsync(enrichedRequest, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = plan.Id }, plan);
    }

    [HttpGet]
    public async Task<IActionResult> Query([FromQuery] DateOnly? targetDate, [FromQuery] Guid? vvnId, [FromQuery] string? status, CancellationToken cancellationToken)
    {
        var query = new OperationPlanQuery
        {
            TargetDate = targetDate,
            VvnId = vvnId,
            Status = status
        };

        var plans = await _service.QueryAsync(query, cancellationToken);
        return Ok(plans);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
    {
        var plan = await _service.GetAsync(id, cancellationToken);
        if (plan is null)
        {
            return NotFound();
        }

        return Ok(plan);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateOperationPlanRequest request, CancellationToken cancellationToken)
    {
        var plan = await _service.UpdateAsync(id, request, cancellationToken);
        if (plan is null)
        {
            return NotFound();
        }

        return Ok(plan);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        var deleted = await _service.DeleteAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound();
    }

    private string GetUserId()
    {
        return User.FindFirst(ClaimTypes.NameIdentifier)?.Value
               ?? User.FindFirst("sub")?.Value
               ?? User.Identity?.Name
               ?? string.Empty;
    }

    private string GetUserName()
    {
        return User.Identity?.Name
               ?? User.FindFirst("name")?.Value
               ?? GetUserId();
    }
}
