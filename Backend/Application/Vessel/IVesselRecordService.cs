namespace Application.Vessel;

using Dtos;
using Domain.Vessel;

public interface IVesselRecordService
{
    Task<List<VesselRecord>> GetVesselRecords();
    Task<VesselRecord> GetVesselRecordByImo(string imo);
    Task<List<VesselRecord>> SearchVesselRecords(string? imoOrNameOrOperator);
    Task<VesselRecord?> RegisterVesselRecord(CreateVesselRecordDto newVesselRecord);
    Task<VesselRecordDto?> UpdateVesselRecord(string imo, UpdateVesselRecordDto dto);
}