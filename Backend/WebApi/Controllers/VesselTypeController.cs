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
        return Ok(vesselType);
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchVesselTypes([FromQuery] string? nameOrDescription)
    {
        return Ok(await service.SearchVesselTypes(nameOrDescription));
    }

    [HttpPost]
    public async Task<ActionResult<VesselType>> RegisterVesselType([FromBody] CreateVesselTypeDto newVesselType)
    {
        var vesselType = await service.RegisterVesselType(newVesselType);
        return CreatedAtAction(nameof(GetVesselTypeById), new { id = vesselType!.Id }, vesselType);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateVesselType(int id, UpdateVesselTypeDto dto)
    {
        await service.UpdateVesselType(id, dto);
        return NoContent();
    }
}