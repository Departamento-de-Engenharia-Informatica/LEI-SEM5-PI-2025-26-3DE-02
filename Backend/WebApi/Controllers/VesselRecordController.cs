using Application.Vessel;
using Application.Vessel.Dtos;
using Microsoft.AspNetCore.Mvc;
using Domain.Vessel;
using WebApi.Filters;

namespace WebApi.Controllers;

[Route("api/vessel-record")]
[ApiController]
public class VesselRecordController(IVesselRecordService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<VesselRecordDto>>> GetVesselRecords()
    {
        return Ok(await service.GetVesselRecords());
    }

    [HttpGet("{imo}")]
    public async Task<ActionResult<VesselRecordDto>> GetVesselRecordByImo(string imo)
    {
        var vesselRecord = await service.GetVesselRecordByImo(new Imo(imo));
        return Ok(vesselRecord);
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchVesselRecords([FromQuery] string? imoOrNameOrOperator)
    {
        return Ok(await service.SearchVesselRecords(imoOrNameOrOperator));
    }

    [HttpPost]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<VesselRecordDto>> RegisterVesselRecord([FromBody] CreateVesselRecordDto newVesselRecord)
    {
        var vesselRecord = await service.RegisterVesselRecord(newVesselRecord);
        return CreatedAtAction(
            nameof(GetVesselRecordByImo),
            new { imo = vesselRecord!.ImoNumber },
            vesselRecord
        );
    }

    [HttpPut("{imo}")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> UpdateVesselRecord(string imo, UpdateVesselRecordDto dto)
    {
        await service.UpdateVesselRecord(new Imo(imo), dto);
        return NoContent();
    }
}