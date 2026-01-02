using Application.VesselVisit.Dtos;
using Domain.ShippingAgent;
using Domain.VesselVisit;
using Domain.Auth;

namespace Application.VesselVisit;

public interface IVesselVisitService
{
    Task<List<VesselVisitDto>> GetAll(UserId userId, Role userRole);
    Task<VesselVisitDto> GetById(int id, UserId userId, Role userRole);
    Task<List<VesselVisitDto>> GetByImoNumber(string imoNumber, UserId userId, Role userRole);
    Task<List<VesselVisitDto>> GetByStatus(VesselVisitStatus status, UserId userId, Role userRole);
    Task<List<VesselVisitDto>> GetByTime(DateTime from, DateTime to, UserId userId, Role userRole);
    
    Task<VesselVisitDto> Create(CreateVesselVisitDto dto, UserId userId);
    Task<VesselVisitDto> Update(int id, UpdateVesselVisitDto dto, UserId userId);
    Task<VesselVisitDto> Submit(int id, UserId userId);
    Task<VesselVisitDto> Approve(int id, ApproveVesselVisitDto dto, UserId userId);
    Task<VesselVisitDto> Reject(int id, RejectVesselVisitDto dto, UserId userId);
    
    Task<List<VesselVisitDecisionDto>> GetDecisionLog(int vesselVisitId);
    
    Task<VesselVisitDto> AddCargoManifest(int vesselVisitId, CreateCargoManifestDto dto, UserId userId);
    Task<VesselVisitDto> RemoveCargoManifest(int vesselVisitId, ManifestType manifestType, UserId userId);
    
    Task<VesselVisitDto> AddCrewMembers(int vesselVisitId, List<CreateCrewMemberDto> crewMembers, UserId userId);
    
    Task<VesselVisitDto> UpdateOperationalStatus(int vesselVisitId, UpdateOperationalStatusDto dto, UserId userId);
    
    // US 4.3.3: Dock Rebalancing
    Task<RebalanceDockResponseDto> GetDockRebalanceProposal(string date, UserId userId, string? authorizationHeader);
    Task<List<VesselVisitDto>> ApplyDockRebalance(ApplyRebalanceDto dto, UserId userId);
}
