using Microsoft.AspNetCore.Mvc;
using Application.Dock;
using Application.Dock.Dtos;

namespace WebApi.Controllers;

[Route("api/dock")]
[ApiController]
public class DockController(IDockService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<Domain.Dock.Dock>>> GetDocks()
    {
        return Ok(await service.GetDocks());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Domain.Dock.Dock>> GetDockById(int id)
    {
        var dock = await service.GetDockById(id);
        return Ok(dock);
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchDocks([FromQuery] string? nameOrLocation, [FromQuery] int? vesselTypeId)
    {
        // If vessel type filter is provided, use it
        if (vesselTypeId.HasValue)
        {
            return Ok(await service.SearchDocksByVesselType(vesselTypeId.Value));
        }
        
        // Otherwise search by name or location
        return Ok(await service.SearchDocks(nameOrLocation));
    }

    [HttpPost]
    public async Task<ActionResult<Domain.Dock.Dock>> RegisterDock([FromBody] CreateDockDto newDock)
    {
        var dock = await service.RegisterDock(newDock);
        return CreatedAtAction(nameof(GetDockById), new { id = dock!.Id }, dock);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateDock(int id, UpdateDockDto dto)
    {
        await service.UpdateDock(id, dto);
        return NoContent();
    }
}