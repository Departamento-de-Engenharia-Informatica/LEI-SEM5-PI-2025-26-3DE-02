using Application.Vessel;
using Application.Vessel.Dtos;
using Domain.Vessel;
using Microsoft.AspNetCore.Mvc;
using WebApi.Filters;

namespace WebApi.Controllers;

[Route("api/vessel-type")]
[ApiController]
public class VesselTypeController(IVesselTypeService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<VesselTypeResponseDto>>> GetVesselTypes()
    {
        return Ok(await service.GetVesselTypes());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<VesselTypeResponseDto>> GetVesselTypeById(int id)
    {
        var vesselType = await service.GetVesselTypeById(new VesselTypeId(id));
        return Ok(vesselType);
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchVesselTypes([FromQuery] string? nameOrDescription)
    {
        return Ok(await service.SearchVesselTypes(nameOrDescription));
    }

    [HttpPost]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<VesselTypeResponseDto>> RegisterVesselType([FromBody] CreateVesselTypeDto newVesselType)
    {
        var vesselType = await service.RegisterVesselType(newVesselType);
        return CreatedAtAction(nameof(GetVesselTypeById), new { id = vesselType!.Id }, vesselType);
    }

    [HttpPut("{id:int}")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> UpdateVesselType(int id, UpdateVesselTypeDto dto)
    {
        await service.UpdateVesselType(new VesselTypeId(id), dto);
        return NoContent();
    }
}