using Domain.Shared;
using Domain.ShippingAgent;

namespace Domain.VesselVisit;

public interface IVesselVisitRepository : IRepository<VesselVisit, VesselVisitId>
{
    Task<IEnumerable<VesselVisit>> GetByImoNumberAsync(string imoNumber);
    Task<IEnumerable<VesselVisit>> GetByStatusAsync(VesselVisitStatus status);
    Task<IEnumerable<VesselVisit>> GetByRepresentativeAsync(int representativeId);
    Task<IEnumerable<VesselVisit>> GetByTimeAsync(DateTime from, DateTime to);
    Task<IEnumerable<VesselVisit>> GetByRepresentativeOrganizationAsync(CitizenId representativeId);
    Task<bool> ExistsAsync(VesselVisitId id);
}
