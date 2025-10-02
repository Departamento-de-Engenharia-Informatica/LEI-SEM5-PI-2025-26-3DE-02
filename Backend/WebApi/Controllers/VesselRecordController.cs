using Application.Vessel;
using Application.Vessel.Dtos;
using Domain.Vessel;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Controllers;

[Route("api/vessel-record")]
[ApiController]
public class VesselRecordController(IVesselRecordService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<VesselRecord>>> GetVesselRecords()
    {
        return Ok(await service.GetVesselRecords());
    }

    [HttpGet("{imo}")]
    public async Task<ActionResult<VesselRecord>> GetVesselRecordByImo(string imo)
    {
        var vesselRecord = await service.GetVesselRecordByImo(imo);
        return Ok(vesselRecord);
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchVesselRecords([FromQuery] string? imoOrNameOrOperator)
    {
        return Ok(await service.SearchVesselRecords(imoOrNameOrOperator));
    }

    [HttpPost]
    public async Task<ActionResult<VesselRecord>> RegisterVesselRecord([FromBody] CreateVesselRecordDto newVesselRecord)
    {
        var vesselRecord = await service.RegisterVesselRecord(newVesselRecord);
        return CreatedAtAction(
            nameof(GetVesselRecordByImo),
            new { imo = vesselRecord!.ImoNumber },
            vesselRecord
        );
    }

    [HttpPut("{imo}")]
    public async Task<IActionResult> UpdateVesselRecord(string imo, UpdateVesselRecordDto dto)
    {
        await service.UpdateVesselRecord(imo, dto);
        return NoContent();
    }
}