namespace Backend.Domain.Interfaces;

using Backend.Domain.Entities.Vessels;

public interface IVesselTypeRepository
{
    Task<List<VesselType>> GetVesselTypes();
    Task<VesselType?> GetVesselTypeById(int id);
    Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription);
    Task RegisterVesselType(VesselType vesselType);
    Task SaveChangesAsync();
    Task<bool> VesselTypeExists(string name, string description);
}