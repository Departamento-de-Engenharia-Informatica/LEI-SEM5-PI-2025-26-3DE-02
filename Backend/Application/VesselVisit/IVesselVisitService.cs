using Application.VesselVisit.Dtos;
using Domain.ShippingAgent;
using Domain.VesselVisit;

namespace Application.VesselVisit;

public interface IVesselVisitService
{
    Task<List<VesselVisitDto>> GetAll();
    Task<VesselVisitDto> GetById(int id);
    Task<List<VesselVisitDto>> GetByImoNumber(string imoNumber);
    Task<List<VesselVisitDto>> GetByStatus(VesselVisitStatus status);
    Task<List<VesselVisitDto>> GetByRepresentative(int representativeId);
    Task<List<VesselVisitDto>> GetByTime(DateTime from, DateTime to);
    Task<List<VesselVisitDto>> GetByRepresentativeOrganization(CitizenId representativeId);
    
    Task<VesselVisitDto> Create(CreateVesselVisitDto dto, int createdBy);
    Task<VesselVisitDto> Update(int id, UpdateVesselVisitDto dto);
    Task<VesselVisitDto> Submit(int id);
    Task<VesselVisitDto> Approve(int id, ApproveVesselVisitDto dto);
    Task<VesselVisitDto> Reject(int id, RejectVesselVisitDto dto);
    
    Task<List<VesselVisitDecisionDto>> GetDecisionLog(int vesselVisitId);
    
    Task<VesselVisitDto> AddCargoManifest(int vesselVisitId, CreateCargoManifestDto dto);
    Task<VesselVisitDto> RemoveCargoManifest(int vesselVisitId, ManifestType manifestType);
    
    Task<VesselVisitDto> AddCrewMembers(int vesselVisitId, List<CreateCrewMemberDto> crewMembers);
}
