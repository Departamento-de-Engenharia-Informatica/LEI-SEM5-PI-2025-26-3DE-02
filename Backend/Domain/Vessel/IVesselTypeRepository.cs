namespace Domain.Vessel;

using Shared;

public interface IVesselTypeRepository : IRepository<VesselType, VesselTypeId>
{
    Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription);
    Task<bool> VesselTypeExists(string name, string description);
    Task<bool> VesselTypeExists(VesselTypeId id, string name, string description);
}