using Domain.Shared;

namespace Domain.Vessel;

public interface IVesselRecordRepository : IRepository<VesselRecord, Imo>
{
    Task<List<VesselRecord>> SearchVesselRecords(string? imoOrNameOrOperator);
    Task<bool> VesselRecordExists(Imo imoNumber, string name, string? currentImoNumber);
}