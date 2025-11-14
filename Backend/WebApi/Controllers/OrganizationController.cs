namespace WebApi.Controllers;

using Microsoft.AspNetCore.Mvc;
using Application.ShippingAgent;
using Domain.ShippingAgent;
using Application.ShippingAgent.Dtos;
using WebApi.Filters;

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
        var organization = await service.GetOrganizationById(new OrganizationId(id));
        return Ok(organization);
    }
    
    [HttpPost]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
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
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> UpdateOrganization(string id, UpdateOrganizationDto dto)
    {
        await service.UpdateOrganization(new OrganizationId(id), dto);
        return NoContent();
    }

    [HttpPut("add-representative/{organizationId}/{representativeId:int}")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> AddRepresentativeToOrganization(string organizationId, int representativeId)
    {
        await service.AddRepresentativeToOrganization(new OrganizationId(organizationId), representativeId);
        return NoContent();
    }
    
    [HttpPut("remove-representative/{organizationId}/{representativeId:int}")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> RemoveRepresentativeFromOrganization(string organizationId, int representativeId)
    {
        await service.RemoveRepresentativeFromOrganization(new OrganizationId(organizationId), representativeId);
        return NoContent();
    }
}