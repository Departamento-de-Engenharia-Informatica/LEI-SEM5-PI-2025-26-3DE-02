using Microsoft.AspNetCore.Mvc;
using Application.Dock;
using Application.Dock.Dtos;
using WebApi.Filters;

namespace WebApi.Controllers;

[Route("api/dock")]
[ApiController]
public class DockController(IDockService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<DockDto>>> GetDocks()
    {
        return Ok(await service.GetDocks());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DockDto>> GetDockById(int id)
    {
        var dock = await service.GetDockById(id);
        return Ok(dock);
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchDocks([FromQuery] string? nameOrLocation, [FromQuery] int? vesselTypeId)
    {
        if (vesselTypeId.HasValue)
        {
            return Ok(await service.SearchDocksByVesselType(vesselTypeId.Value));
        }
        
        return Ok(await service.SearchDocks(nameOrLocation));
    }

    [HttpPost]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<DockDto>> RegisterDock([FromBody] CreateDockDto newDock)
    {
        var dock = await service.RegisterDock(newDock);
        return CreatedAtAction(nameof(GetDockById), new { id = dock!.Id }, dock);
    }

    [HttpPut("{id:int}")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> UpdateDock(int id, UpdateDockDto dto)
    {
        var dock = await service.UpdateDock(id, dto);
        return Ok(dock);
    }
}