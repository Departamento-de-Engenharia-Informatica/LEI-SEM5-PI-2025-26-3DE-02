using Domain.Vessel;
using Domain.Common;
using Application.Vessel.Dtos;

namespace Application.Vessel;

public class VesselRecordService(IVesselRecordRepository vesselRecordRepository, 
    IVesselTypeRepository vesselTypeRepository) : IVesselRecordService
{
    public async Task<List<VesselRecord>> GetVesselRecords()
    {
        return await vesselRecordRepository.GetVesselRecords();
    }
    
    public async Task<VesselRecord> GetVesselRecordByImo(string imo)
    {
        var result = await vesselRecordRepository.GetVesselRecordByImo(imo);

        return result ?? throw new NotFoundHttpException("Vessel Record not found");
    }
    
    public async Task<List<VesselRecord>> SearchVesselRecords(string? imoOrNameOrOperator)
    {
        return await vesselRecordRepository.SearchVesselRecords(imoOrNameOrOperator);
    }
    
    public async Task<VesselRecord?> RegisterVesselRecord(CreateVesselRecordDto newVesselRecord)
    {   
        var vesselType = await vesselTypeRepository.GetVesselTypeById(newVesselRecord.VesselTypeId);
        if (vesselType is null) throw new NotFoundHttpException("Vessel type not found");
        
        var imo = new Imo(newVesselRecord.ImoNumber);
        var exists = await vesselRecordRepository.VesselRecordExists(imo.Value, newVesselRecord.Name, null);
        if (exists) throw new AlreadyExistHttpException("Vessel record with the same IMO Number or name already exists");
        
        var vesselRecord = new VesselRecord(
            imo,
            newVesselRecord.Name,
            newVesselRecord.VesselTypeId,
            newVesselRecord.Owner);

        await vesselRecordRepository.RegisterVesselRecord(vesselRecord);

        return vesselRecord;
    }

    public async Task<VesselRecordDto?> UpdateVesselRecord(string imo, UpdateVesselRecordDto dto)
    {
        var vesselRecord = await vesselRecordRepository.GetVesselRecordByImo(imo);
        if (vesselRecord is null) throw new NotFoundHttpException("Vessel record not found");
        
        var exists = await vesselRecordRepository.VesselRecordExists(imo, dto.Name, vesselRecord.ImoNumber!.Value);
        if (exists)
            throw new AlreadyExistHttpException("Vessel record with the same IMO Number or name already exists");
        
        var vesselType = await vesselTypeRepository.GetVesselTypeById(dto.VesselTypeId);
        if (vesselType is null) throw new NotFoundHttpException("Vessel type not found");

        vesselRecord.Update(
            dto.Name,
            dto.VesselTypeId,
            dto.Owner);

        await vesselRecordRepository.SaveChangesAsync();

        return new VesselRecordDto(
            vesselRecord.ImoNumber.Value,
            vesselRecord.Name!,
            vesselRecord.VesselOwner!,
            vesselRecord.VesselType
        );
    }
}