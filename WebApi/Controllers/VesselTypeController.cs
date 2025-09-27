using Application.Vessel;
using Application.Vessel.Dtos;
using Domain.Vessel;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Controllers;

[Route("api/vessel-type")]
[ApiController]
public class VesselTypeController(IVesselTypeService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<VesselType>>> GetVesselTypes()
    {
        return Ok(await service.GetVesselTypes());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<VesselType>> GetVesselTypeById(int id)
    {
        var vesselType = await service.GetVesselTypeById(id);
        if (vesselType == null)
            return NotFound(new { message = "Vessel type not found or invalid data." });

        return Ok(vesselType);
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchVesselTypes([FromQuery] string? nameOrDescription)
    {
        return Ok(await service.SearchVesselTypes(nameOrDescription));
    }

    [HttpPost]
    public async Task<ActionResult<VesselType>> RegisterVesselType(CreateVesselTypeDto newVesselType)
    {
        var vesselType = await service.RegisterVesselType(newVesselType);
        if (vesselType is null)
            return BadRequest(new { message = "Vessel type with the same name or description already exists or invalid data." });

        return CreatedAtAction(nameof(GetVesselTypeById), new { id = vesselType.Id }, vesselType);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateVesselType(int id, UpdateVesselTypeDto dto)
    {
        var vesselType = await service.UpdateVesselType(id, dto);
        if (vesselType is null)
            return NotFound(new { message = "Vessel type not found or invalid data." });

        return NoContent();
    }
}