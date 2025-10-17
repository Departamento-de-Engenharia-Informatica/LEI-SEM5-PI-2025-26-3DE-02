namespace Application.Vessel;

using Dtos;
using Domain.Vessel;

public interface IVesselRecordService
{
    Task<List<VesselRecordDto>> GetVesselRecords();
    Task<VesselRecordDto> GetVesselRecordByImo(Imo imo);
    Task<List<VesselRecordDto>> SearchVesselRecords(string? imoOrNameOrOperator);
    Task<VesselRecordDto?> RegisterVesselRecord(CreateVesselRecordDto newVesselRecord);
    Task<VesselRecordDto?> UpdateVesselRecord(Imo imo, UpdateVesselRecordDto dto);
}