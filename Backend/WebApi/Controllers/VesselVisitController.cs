using Application.VesselVisit;
using Application.VesselVisit.Dtos;
using Domain.ShippingAgent;
using Domain.VesselVisit;
using Domain.Auth;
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
    
    private UserId GetUserIdFromContext()
    {
        var userIdString = HttpContext.Items["UserId"] as string;
        if (string.IsNullOrEmpty(userIdString))
            throw new UnauthorizedException("User ID not found in context");
        
        return new UserId(userIdString);
    }
    
    private Role GetUserRoleFromContext()
    {
        var roleString = HttpContext.Items["Role"] as string;
        if (string.IsNullOrEmpty(roleString) || !Enum.TryParse<Role>(roleString, out var role))
            return Role.NoPermission;
        
        return role;
    }
    
    [HttpGet]
    public async Task<ActionResult<List<VesselVisitDto>>> GetAll(
        [FromQuery] string? imoNumber,
        [FromQuery] VesselVisitStatus? status,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to)
    {
        var userId = GetUserIdFromContext();
        var userRole = GetUserRoleFromContext();

        if (!string.IsNullOrWhiteSpace(imoNumber))
        {
            var byImo = await _service.GetByImoNumber(imoNumber, userId, userRole);
            return Ok(byImo);
        }

        if (status.HasValue)
        {
            var byStatus = await _service.GetByStatus(status.Value, userId, userRole);
            return Ok(byStatus);
        }
        
        if (from.HasValue && to.HasValue)
        {
            var byTime = await _service.GetByTime(from.Value, to.Value, userId, userRole);
            return Ok(byTime);
        }

        var all = await _service.GetAll(userId, userRole);
        return Ok(all);
    }
    
    [HttpGet("{id}")]
    public async Task<ActionResult<VesselVisitDto>> GetById(int id)
    {
        var userId = GetUserIdFromContext();
        var userRole = GetUserRoleFromContext();
        
        var vesselVisit = await _service.GetById(id, userId, userRole);
        return Ok(vesselVisit);
    }
    
    [HttpPost]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> Create([FromBody] CreateVesselVisitDto dto)
    {
        var userId = GetUserIdFromContext();
        var vesselVisit = await _service.Create(dto, userId);
        
        return CreatedAtAction(
            nameof(GetById),
            new { id = vesselVisit.Id },
            vesselVisit
        );
    }
    
    [HttpPatch("{id}")]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> Update(int id, [FromBody] UpdateVesselVisitDto dto)
    {
        var userId = GetUserIdFromContext();
        var updated = await _service.Update(id, dto, userId);
        return Ok(updated);
    }
    
    [HttpPost("{id}/submit")]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> Submit(int id)
    {
        var userId = GetUserIdFromContext();
        var submitted = await _service.Submit(id, userId);
        return Ok(submitted);
    }

    
    [HttpPost("{id}/approve")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<VesselVisitDto>> Approve(int id, [FromBody] ApproveVesselVisitDto dto)
    {
        var userId = GetUserIdFromContext();
        var approved = await _service.Approve(id, dto, userId);
        return Ok(approved);
    }
    
    [HttpPost("{id}/reject")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<VesselVisitDto>> Reject(int id, [FromBody] RejectVesselVisitDto dto)
    {
        var userId = GetUserIdFromContext();
        var rejected = await _service.Reject(id, dto, userId);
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
        [FromBody] CreateCargoManifestDto dto)
    {
        var userId = GetUserIdFromContext();
        var updated = await _service.AddCargoManifest(id, dto, userId);
        return Ok(updated);
    }
    
    [HttpDelete("{id}/cargo-manifests/{type}")]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> RemoveCargoManifest(
        int id, 
        ManifestType type)
    {
        var userId = GetUserIdFromContext();
        var updated = await _service.RemoveCargoManifest(id, type, userId);
        return Ok(updated);
    }
    
    [HttpPost("{id}/crew-members")]
    [AuthorizeRole("Administrator", "ShippingAgent")]
    public async Task<ActionResult<VesselVisitDto>> AddCrewMembers(
        int id, 
        [FromBody] List<CreateCrewMemberDto> crewMembers)
    {
        var userId = GetUserIdFromContext();
        var updated = await _service.AddCrewMembers(id, crewMembers, userId);
        return Ok(updated);
    }
    
    [HttpPatch("{id}/operational-status")]
    [AuthorizeRole("Administrator", "LogisticsOperator", "PortAuthorityOfficer")]
    public async Task<ActionResult<VesselVisitDto>> UpdateOperationalStatus(
        int id,
        [FromBody] UpdateOperationalStatusDto dto)
    {
        var userId = GetUserIdFromContext();
        var updated = await _service.UpdateOperationalStatus(id, dto, userId);
        return Ok(updated);
    }

    // ========================================================================
    // US 4.3.3: Dock Rebalancing
    // ========================================================================

    /// <summary>
    /// Get dock rebalancing proposal for approved vessel visits on a given date
    /// </summary>
    [HttpPost("rebalance/proposal")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<RebalanceDockResponseDto>> GetRebalanceProposal(
        [FromBody] RebalanceDockRequestDto dto)
    {
        dto.Validate();
        var userId = GetUserIdFromContext();
        
        // Extract Authorization header to forward to Prolog service
        var authHeader = Request.Headers["Authorization"].FirstOrDefault();
        
        var proposal = await _service.GetDockRebalanceProposal(dto.Date, userId, authHeader);
        return Ok(proposal);
    }

    /// <summary>
    /// Apply dock rebalancing reassignments after officer review
    /// </summary>
    [HttpPost("rebalance/apply")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<List<VesselVisitDto>>> ApplyRebalance(
        [FromBody] ApplyRebalanceDto dto)
    {
        dto.Validate();
        var userId = GetUserIdFromContext();
        var updated = await _service.ApplyDockRebalance(dto, userId);
        return Ok(updated);
    }
}

