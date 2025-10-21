using Domain.Shared;

namespace Domain.VesselVisit;

public interface IVesselVisitRepository : IRepository<VesselVisit, VesselVisitId>
{
    Task<IEnumerable<VesselVisit>> GetByImoNumberAsync(string imoNumber);
    Task<IEnumerable<VesselVisit>> GetByStatusAsync(VesselVisitStatus status);
    Task<IEnumerable<VesselVisit>> GetByRepresentativeAsync(int representativeId);
    Task<IEnumerable<VesselVisit>> GetByTimeAsync(DateTime from, DateTime to);
    Task<bool> ExistsAsync(VesselVisitId id);
}
