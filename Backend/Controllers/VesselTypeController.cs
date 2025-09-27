using System.Formats.Tar;
using System.Threading.Tasks;
using Backend.Domain.Entities.Vessels;
using Microsoft.AspNetCore.Mvc;
using Backend.Application.Services;
using Backend.Application.Contracts.DTO;
using Backend.Application.Contracts.Interfaces;

namespace Backend.Controllers;

[Route("api/[controller]")]
[ApiController]
public class VesselTypeController(IVesselTypeService service) : ControllerBase
{
    private readonly IVesselTypeService _service = service;

    [HttpGet]
    public async Task<ActionResult<List<VesselType>>> GetVesselTypes()
    {
        return Ok(await _service.GetVesselTypes());
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<VesselType>> GetVesselTypeById(int id)
    {
        var vesselType = await _service.GetVesselTypeById(id);
        if (vesselType == null)
            return NotFound(new { message = "Vessel type not found or invalid data." });

        return Ok(vesselType);
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchVesselTypes([FromQuery] string? nameOrDescription)
    {
        return Ok(await _service.SearchVesselTypes(nameOrDescription));
    }

    [HttpPost]
    public async Task<ActionResult<VesselType>> RegisterVesselType(CreatingVesselTypeDTO newVesselType)
    {
        var vesselType = await _service.RegisterVesselType(newVesselType);
        if (vesselType is null)
            return BadRequest(new { message = "Vessel type with the same name or description already exists or invalid data." });

        return CreatedAtAction(nameof(GetVesselTypeById), new { id = vesselType.Id }, vesselType);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateVesselType(int id, VesselTypeDTO dto)
    {
        var vesselType = await _service.UpdateVesselType(id, dto);
        if (vesselType is null)
            return NotFound(new { message = "Vessel type not found or invalid data." });

        return NoContent();
    }
}