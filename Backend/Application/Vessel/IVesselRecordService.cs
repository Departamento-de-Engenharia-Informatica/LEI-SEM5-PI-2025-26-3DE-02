namespace Application.Vessel;

using Dtos;
using Domain.Vessel;

public interface IVesselRecordService
{
    Task<List<VesselRecordDto>> GetVesselRecords();
    Task<VesselRecordDto> GetVesselRecordByImo(string imo);
    Task<List<VesselRecordDto>> SearchVesselRecords(string? imoOrNameOrOperator);
    Task<VesselRecordDto?> RegisterVesselRecord(CreateVesselRecordDto newVesselRecord);
    Task<VesselRecordDto?> UpdateVesselRecord(string imo, UpdateVesselRecordDto dto);
}