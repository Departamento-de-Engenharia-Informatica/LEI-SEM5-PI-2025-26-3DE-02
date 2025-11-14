using Application.VesselVisit;
using Application.VesselVisit.Dtos;
using Domain.ShippingAgent;
using Domain.VesselVisit;
using Microsoft.AspNetCore.Mvc;
using WebApi.Filters;

namespace WebApi.Controllers;

[Route("api/vessel-visits")]
[ApiController]
public class VesselVisitController : ControllerBase
{
    private readonly IVesselVisitService _service;

    public VesselVisitController(IVesselVisitService service)
    {
        _service = service;
    }
    
    [HttpGet]
    public async Task<ActionResult<List<VesselVisitDto>>> GetAll(
        [FromQuery] string? imoNumber,
        [FromQuery] VesselVisitStatus? status,
        [FromQuery] int? representativeId,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to)
    {
        if (!string.IsNullOrWhiteSpace(imoNumber))
        {
            var byImo = await _service.GetByImoNumber(imoNumber);
            return Ok(byImo);
        }

        if (status.HasValue)
        {
            var byStatus = await _service.GetByStatus(status.Value);
            return Ok(byStatus);
        }

        if (representativeId.HasValue)
        {
            var byRepresentative = await _service.GetByRepresentative(representativeId.Value);
            return Ok(byRepresentative);
        }
        
        if (from.HasValue && to.HasValue)
        {
            var byTime = await _service.GetByTime(from.Value, to.Value);
            return Ok(byTime);
        }

        var all = await _service.GetAll();
        return Ok(all);
    }
    
    [HttpGet("{representativeId:int}/by-organization")]
    public async Task<ActionResult<List<VesselVisitDto>>> GetByRepresentativeOrganization(int representativeId)
    {
        var byOrg = await _service.GetByRepresentativeOrganization(new CitizenId(representativeId));
        return Ok(byOrg);
    }
    
    [HttpGet("{id}")]
    public async Task<ActionResult<VesselVisitDto>> GetById(int id)
    {
        var vesselVisit = await _service.GetById(id);
        return Ok(vesselVisit);
    }
    
    [HttpPost]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> Create([FromBody] CreateVesselVisitDto dto)
    {
        var vesselVisit = await _service.Create(dto, dto.ShippingAgentRepresentativeId);
        
        return CreatedAtAction(
            nameof(GetById),
            new { id = vesselVisit.Id },
            vesselVisit
        );
    }
    
    [HttpPatch("{id}")]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> Update(int id, [FromBody] UpdateVesselVisitDto dto, [FromQuery] int representativeId)
    {
        var updated = await _service.Update(id, dto, representativeId);
        return Ok(updated);
    }
    
    [HttpPost("{id}/submit")]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> Submit(
        int id,
        [FromQuery] int representativeId)
    {
        var submitted = await _service.Submit(id, representativeId);
        return Ok(submitted);
    }

    
    [HttpPost("{id}/approve")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<VesselVisitDto>> Approve(int id, [FromBody] ApproveVesselVisitDto dto)
    {
        var approved = await _service.Approve(id, dto);
        return Ok(approved);
    }
    
    [HttpPost("{id}/reject")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<VesselVisitDto>> Reject(int id, [FromBody] RejectVesselVisitDto dto)
    {
        var rejected = await _service.Reject(id, dto);
        return Ok(rejected);
    }

    [HttpGet("{id}/decision-log")]
    public async Task<ActionResult<List<VesselVisitDecisionDto>>> GetDecisionLog(int id)
    {
        var decisionLog = await _service.GetDecisionLog(id);
        return Ok(decisionLog);
    }

    [HttpPost("{id}/cargo-manifests")]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> AddCargoManifest(
        int id, 
        [FromBody] CreateCargoManifestDto dto, [FromQuery] int representativeId)
    {
        var updated = await _service.AddCargoManifest(id, dto, representativeId);
        return Ok(updated);
    }
    
    [HttpDelete("{id}/cargo-manifests/{type}")]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> RemoveCargoManifest(
        int id, 
        ManifestType type, [FromQuery] int representativeId)
    {
        var updated = await _service.RemoveCargoManifest(id, type, representativeId);
        return Ok(updated);
    }
    
    [HttpPost("{id}/crew-members")]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> AddCrewMembers(
        int id, 
        [FromBody] List<CreateCrewMemberDto> crewMembers, [FromQuery] int representativeId)
    {
        var updated = await _service.AddCrewMembers(id, crewMembers, representativeId);
        return Ok(updated);
    }
}