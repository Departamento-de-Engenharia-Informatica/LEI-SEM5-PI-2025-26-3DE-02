namespace WebApi.Controllers;

using Domain.Vessel;
using Microsoft.AspNetCore.Mvc;
using Application.ShippingAgent;
using Domain.ShippingAgent;
using Application.ShippingAgent.Dtos;

[Route("api/organization")]
[ApiController]
public class OrganizationController(IOrganizationService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<OrganizationResponseDto>>> GetOrganizations()
    {
        return Ok(await service.GetOrganizations());
    }
    
    [HttpGet("{id}")]
    public async Task<ActionResult<OrganizationResponseDto>> GetOrganizationById(string id)
    {
        var organization = await service.GetOrganizationById(id);
        return Ok(organization);
    }
    
    [HttpPost]
    public async Task<ActionResult<OrganizationResponseDto>> RegisterRepresentative([FromBody] CreateOrganizationDto newOrganization)
    {
        var organization = await service.RegisterOrganization(newOrganization);
        return CreatedAtAction(
            nameof(GetOrganizationById),
            new { id = organization!.Id },
            organization
        );
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateOrganization(string id, UpdateOrganizationDto dto)
    {
        await service.UpdateOrganization(id, dto);
        return NoContent();
    }

    [HttpPut("add-representative/{organizationId}/{representativeId:int}")]
    public async Task<IActionResult> AddRepresentativeToOrganization(string organizationId, int representativeId)
    {
        await service.AddRepresentativeToOrganization(organizationId, representativeId);
        return NoContent();
    }
    
    [HttpPut("remove-representative/{organizationId}/{representativeId:int}")]
    public async Task<IActionResult> RemoveRepresentativeFromOrganization(string organizationId, int representativeId)
    {
        await service.RemoveRepresentativeFromOrganization(organizationId, representativeId);
        return NoContent();
    }
}