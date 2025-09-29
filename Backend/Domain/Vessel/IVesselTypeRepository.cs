namespace Domain.Vessel;

public interface IVesselTypeRepository
{
    Task<List<VesselType>> GetVesselTypes();
    Task<VesselType?> GetVesselTypeById(int id);
    Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription);
    Task RegisterVesselType(VesselType vesselType);
    Task SaveChangesAsync();
    Task<bool> VesselTypeExists(string name, string description);
    Task<bool> VesselTypeExists(int id, string name, string description);
}