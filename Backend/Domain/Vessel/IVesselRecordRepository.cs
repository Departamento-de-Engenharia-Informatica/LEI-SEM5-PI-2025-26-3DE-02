namespace Domain.Vessel;

public interface IVesselRecordRepository
{
    Task<List<VesselRecord>> GetVesselRecords();
    Task<VesselRecord?> GetVesselRecordByImo(string imo);
    Task<List<VesselRecord>> SearchVesselRecords(string? imoOrNameOrOperator);
    Task RegisterVesselRecord(VesselRecord vesselRecord);
    Task SaveChangesAsync();
    Task<bool> VesselRecordExists(string imoNumber, string name, string? currentImoNumber);
}