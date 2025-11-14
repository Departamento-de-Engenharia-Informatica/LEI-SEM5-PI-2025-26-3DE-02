using Microsoft.AspNetCore.Mvc;
using Application.ShippingAgent;
using Domain.ShippingAgent;
using Application.ShippingAgent.Dtos;
using WebApi.Filters;

namespace WebApi.Controllers;

[Route("api/representative")]
[ApiController]
public class RepresentativeController(IRepresentativeService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<RepresentativeResponseDto>>> GetRepresentatives()
    {
        return Ok(await service.GetRepresentatives());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RepresentativeResponseDto>> GetRepresentativeById(int id)
    {
        var representative = await service.GetRepresentativeById(new CitizenId(id));
        return Ok(representative);
    }

    [HttpPost]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<RepresentativeResponseDto>> RegisterRepresentative([FromBody] CreateRepresentativeDto newRepresentative)
    {
        var representative = await service.RegisterRepresentative(newRepresentative);
        return CreatedAtAction(
            nameof(GetRepresentativeById),
            new { id = representative!.CitizenId },
            representative
        );
    }

    [HttpPut("{id:int}")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> UpdateRepresentative(int id, UpdateRepresentativeDto dto)
    {
        await service.UpdateRepresentative(new CitizenId(id), dto);
        return NoContent();
    }
    
    [HttpPut("change-citizenId/{currentId}/{newId:int}")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> ChangeRepresentativeCitizenId(int currentId, int newId)
    {
        await service.ChangeCitizenId(new CitizenId(currentId), newId);
        return NoContent();
    }

    [HttpPatch("deactivate/{id:int}")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> DeactivateRepresentative(int id)
    {
        await service.DeactivateRepresentative(new CitizenId(id));
        return NoContent();
    }

    [HttpPatch("activate/{id:int}")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> ActivateRepresentative(int id)
    {
        await service.ActivateRepresentative(new CitizenId(id));
        return NoContent();
    }
}