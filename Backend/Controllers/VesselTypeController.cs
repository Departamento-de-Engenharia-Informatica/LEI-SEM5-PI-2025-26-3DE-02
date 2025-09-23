using System.Formats.Tar;
using Backend.Domain.Vessels;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[Route("api/[controller]")]
[ApiController]
public class VesselTypeController : ControllerBase
{

    private static readonly List<VesselType> vesselTypes =
    [
        new() {
            Id = 1,
            Name = "Container Ship",
            Description = "A large ship designed to carry containers.",
            Capacity = 20000,
            MaxNumberOfRows = 24,
            MaxNumberOfBays = 12,
            MaxNumberOfTiers = 10
        },
        new() {
            Id = 2,
            Name = "Bulk Carrier",
            Description = "A ship designed to transport unpackaged bulk cargo.",
            Capacity = 50000,
            MaxNumberOfRows = 20,
            MaxNumberOfBays = 10,
            MaxNumberOfTiers = 8
        },
        new() {
            Id = 3,
            Name = "Tanker",
            Description = "A ship designed to transport liquid cargo.",
            Capacity = 30000,
            MaxNumberOfRows = 18,
            MaxNumberOfBays = 9,
            MaxNumberOfTiers = 7
        },
        new() {
            Id = 3,
            Name = "Tanker 2.0",
            Description = "A ship designed to transport solid cargo.",
            Capacity = 30000,
            MaxNumberOfRows = 18,
            MaxNumberOfBays = 9,
            MaxNumberOfTiers = 7
        }
    ];

    [HttpGet]
    public ActionResult<List<VesselType>> GetVesselTypes()
    {
        return Ok(vesselTypes);
    }

    [HttpGet("{id}")]
    public ActionResult<VesselType> GetVesselTypeById(int id)
    {
        var vesselType = vesselTypes.FirstOrDefault(vt => vt.Id == id);
        if (vesselType == null)
            return NotFound();

        return Ok(vesselType);
    }

    [HttpGet("search")]
    public IActionResult SearchVesselTypes([FromQuery] string? nameOrDescription)
    {
        if (string.IsNullOrWhiteSpace(nameOrDescription))
            return Ok(vesselTypes);

        var matchingVesselTypes = vesselTypes.Where(vt =>
            (vt.Name != null && vt.Name.Contains(nameOrDescription, StringComparison.OrdinalIgnoreCase)) ||
            (vt.Description != null && vt.Description.Contains(nameOrDescription, StringComparison.OrdinalIgnoreCase))
        ).ToList();

        return Ok(matchingVesselTypes);
    }

    [HttpPost]
    public ActionResult<VesselType> RegisterVesselType(VesselType newVesselType)
    {
        if (newVesselType is null)
            return BadRequest();

        newVesselType.Id = vesselTypes.Max(vt => vt.Id) + 1;
        vesselTypes.Add(newVesselType);
        return CreatedAtAction(nameof(GetVesselTypeById), new { id = newVesselType.Id }, newVesselType);
    }

    [HttpPut("{id}")]
    public IActionResult UpdateVesselType(int id, VesselType updatedVesselType)
    {
        var vesselType = vesselTypes.FirstOrDefault(vt => vt.Id == id);
        if (vesselType is null)
            return NotFound();

        vesselType.Name = updatedVesselType.Name;
        vesselType.Description = updatedVesselType.Description;
        vesselType.Capacity = updatedVesselType.Capacity;
        vesselType.MaxNumberOfRows = updatedVesselType.MaxNumberOfRows;
        vesselType.MaxNumberOfBays = updatedVesselType.MaxNumberOfBays;
        vesselType.MaxNumberOfTiers = updatedVesselType.MaxNumberOfTiers;

        return NoContent();
    }
}
