namespace Domain.VesselVisit;

/// <summary>
/// Repository interface for VesselVisit aggregate root
/// </summary>
public interface IVesselVisitRepository
{
    Task<VesselVisit?> GetByIdAsync(int id);
    Task<IEnumerable<VesselVisit>> GetAllAsync();
    Task<IEnumerable<VesselVisit>> GetByVesselIdAsync(int vesselId);
    Task<IEnumerable<VesselVisit>> GetByStatusAsync(VesselVisitStatus status);
    Task<IEnumerable<VesselVisit>> GetByRepresentativeAsync(int representativeId);
    Task<VesselVisit> AddAsync(VesselVisit vesselVisit);
    Task UpdateAsync(VesselVisit vesselVisit);
    Task DeleteAsync(int id);
    Task<bool> ExistsAsync(int id);
}

