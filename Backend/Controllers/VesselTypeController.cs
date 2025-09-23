using System.Formats.Tar;
using System.Threading.Tasks;
using Backend.Domain.Vessels;
using Backend.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Backend.Controllers;

[Route("api/[controller]")]
[ApiController]
public class VesselTypeController(VesselTypeContext context) : ControllerBase
{
    private readonly VesselTypeContext _context = context;

    [HttpGet]
    public async Task<ActionResult<List<VesselType>>> GetVesselTypes()
    {
        return Ok(await _context.VesselTypes.ToListAsync());
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<VesselType>> GetVesselTypeById(int id)
    {
        var vesselType = await _context.VesselTypes.FindAsync(id);
        if (vesselType == null)
            return NotFound();

        return Ok(vesselType);
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchVesselTypes([FromQuery] string? nameOrDescription)
    {
        if (string.IsNullOrWhiteSpace(nameOrDescription))
            return Ok(await _context.VesselTypes.ToListAsync());

        var matchingVesselTypes = await _context.VesselTypes.Where(vt =>
            (vt.Name != null && vt.Name.Contains(nameOrDescription, StringComparison.OrdinalIgnoreCase)) ||
            (vt.Description != null && vt.Description.Contains(nameOrDescription, StringComparison.OrdinalIgnoreCase))
        ).ToListAsync();

        return Ok(matchingVesselTypes);
    }

    [HttpPost]
    public async Task<ActionResult<VesselType>> RegisterVesselType(VesselType newVesselType)
    {
        if (newVesselType is null)
            return BadRequest();

        _context.VesselTypes.Add(newVesselType);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetVesselTypeById), new { id = newVesselType.Id }, newVesselType);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateVesselType(int id, VesselType updatedVesselType)
    {
        var vesselType = await _context.VesselTypes.FindAsync(id);
        if (vesselType is null)
            return NotFound();

        vesselType.Name = updatedVesselType.Name;
        vesselType.Description = updatedVesselType.Description;
        vesselType.Capacity = updatedVesselType.Capacity;
        vesselType.MaxNumberOfRows = updatedVesselType.MaxNumberOfRows;
        vesselType.MaxNumberOfBays = updatedVesselType.MaxNumberOfBays;
        vesselType.MaxNumberOfTiers = updatedVesselType.MaxNumberOfTiers;

        await _context.SaveChangesAsync();

        return NoContent();
    }
}