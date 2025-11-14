using Application.Resource;
using Application.Resource.Dtos;
using Domain.Resource;
using Microsoft.AspNetCore.Mvc;
using WebApi.Filters;

namespace WebApi.Controllers;

[Route("api/resources")]
[ApiController]
public class ResourceController : ControllerBase
{
    private readonly IResourceService _resourceService;

    public ResourceController(IResourceService resourceService)
    {
        _resourceService = resourceService;
    }

    [HttpGet]
    public async Task<ActionResult<List<ResourceDto>>> GetAllResources()
    {
        var resources = await _resourceService.GetAllResources();
        return Ok(resources);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ResourceDto>> GetResourceById(int id)
    {
        var resource = await _resourceService.GetResourceById(id);
        return Ok(resource);
    }

    [HttpGet("search")]
    public async Task<ActionResult<List<ResourceDto>>> SearchResources(
        [FromQuery] string? code,
        [FromQuery] string? description,
        [FromQuery] ResourceKind? kind,
        [FromQuery] ResourceStatus? status,
        [FromQuery] string? assignedArea)
    {
        var resources = await _resourceService.SearchResources(code, description, kind, status, assignedArea);
        return Ok(resources);
    }


    [HttpPost]
    [AuthorizeRole("Administrator", "LogisticsOperator")]
    public async Task<ActionResult<ResourceDto>> CreateResource([FromBody] CreateResourceDto dto)
    {
        var resource = await _resourceService.CreateResource(dto);
        return CreatedAtAction(nameof(GetResourceById), new { id = resource.Id }, resource);
    }


    [HttpPut("{id:int}")]
    [AuthorizeRole("Administrator", "LogisticsOperator")]
    public async Task<ActionResult<ResourceDto>> UpdateResource(int id, [FromBody] UpdateResourceDto dto)
    {
        var resource = await _resourceService.UpdateResource(id, dto);
        return Ok(resource);
    }


    [HttpPatch("{id:int}/status")]
    [AuthorizeRole("Administrator", "LogisticsOperator")]
    public async Task<IActionResult> UpdateResourceStatus(int id, [FromBody] UpdateResourceStatusDto dto)
    {
        await _resourceService.UpdateResourceStatus(id, dto);
        return NoContent();
    }
}
