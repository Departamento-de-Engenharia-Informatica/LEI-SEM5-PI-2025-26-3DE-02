using Domain.Vessel;
using Domain.Common;
using Application.Vessel.Dtos;
using Domain.Shared;

namespace Application.Vessel;

public class VesselRecordService(
    IVesselRecordRepository vesselRecordRepository,
    IVesselTypeRepository vesselTypeRepository,
    IUnitOfWork unitOfWork) : IVesselRecordService
{
    public async Task<List<VesselRecordDto>> GetVesselRecords()
    {
        var records = await vesselRecordRepository.GetAllAsync();
        return records.Select(MapToDto).ToList();
    }

    public async Task<VesselRecordDto> GetVesselRecordByImo(Imo imo)
    {
        var result = await vesselRecordRepository.GetByIdAsync(imo);
        return result is null ? throw new NotFoundHttpException("Vessel Record not found") : MapToDto(result);
    }

    public async Task<List<VesselRecordDto>> SearchVesselRecords(string? imoOrNameOrOperator)
    {
        var records = await vesselRecordRepository.SearchVesselRecords(imoOrNameOrOperator);
        return records.Select(MapToDto).ToList();
    }

    public async Task<VesselRecordDto?> RegisterVesselRecord(CreateVesselRecordDto newVesselRecord)
    {
        var vesselType = await vesselTypeRepository.GetByIdAsync(new VesselTypeId(newVesselRecord.VesselTypeId));
        if (vesselType is null) throw new NotFoundHttpException("Vessel type not found");

        var imo = new Imo(newVesselRecord.ImoNumber);
        var exists = await vesselRecordRepository.VesselRecordExists(imo, newVesselRecord.Name, null);
        if (exists) throw new ConflictHttpException("Vessel record with the same IMO Number or name already exists");

        if (newVesselRecord.Length > vesselType.Measurements.Length ||
            newVesselRecord.Beam > vesselType.Measurements.Beam ||
            newVesselRecord.Draft > vesselType.Measurements.Draft)
        {
            throw new ConflictHttpException(
                "Vessel measurements exceed the maximum allowed for the selected vessel type");
        }

        var measurements = new VesselMeasurements(
            newVesselRecord.Length,
            newVesselRecord.Beam,
            newVesselRecord.Draft);

        var vesselRecord = new VesselRecord(
            imo,
            newVesselRecord.Name,
            new VesselTypeId(newVesselRecord.VesselTypeId),
            newVesselRecord.VesselOwner,
            newVesselRecord.VesselOperator,
            measurements);

        await vesselRecordRepository.AddAsync(vesselRecord);
        await unitOfWork.CommitAsync();

        var savedVesselRecord = await vesselRecordRepository.GetByIdAsync(imo);
        return savedVesselRecord is null
            ? throw new NotFoundHttpException("Vessel record not found")
            : MapToDto(savedVesselRecord);
    }

    public async Task<VesselRecordDto?> UpdateVesselRecord(Imo imo, UpdateVesselRecordDto dto)
    {
        var vesselRecord = await vesselRecordRepository.GetByIdAsync(imo);
        if (vesselRecord is null) throw new NotFoundHttpException("Vessel record not found");

        var exists = await vesselRecordRepository.VesselRecordExists(imo, dto.Name, vesselRecord.Id.Value);
        if (exists)
            throw new ConflictHttpException("Vessel record with the same IMO Number or name already exists");

        var vesselType = await vesselTypeRepository.GetByIdAsync(new VesselTypeId(dto.VesselTypeId));
        if (vesselType is null) throw new NotFoundHttpException("Vessel type not found");
        
        if (dto.Length > vesselType.Measurements.Length ||
            dto.Beam > vesselType.Measurements.Beam ||
            dto.Draft > vesselType.Measurements.Draft)
        {
            throw new ConflictHttpException(
                "Vessel measurements exceed the maximum allowed for the selected vessel type");
        }

        var measurements = new VesselMeasurements(
            dto.Length,
            dto.Beam,
            dto.Draft);

        vesselRecord.Update(
            dto.Name,
            new VesselTypeId(dto.VesselTypeId),
            dto.VesselOwner,
            dto.VesselOperator,
            measurements);

        await unitOfWork.CommitAsync();

        var savedVesselRecord = await vesselRecordRepository.GetByIdAsync(imo);
        return savedVesselRecord is null
            ? throw new NotFoundHttpException("Vessel record not found")
            : MapToDto(savedVesselRecord);
    }

    private static VesselRecordDto MapToDto(VesselRecord vesselRecord)
    {
        return new VesselRecordDto(
            vesselRecord.Id.Value,
            vesselRecord.Name!,
            vesselRecord.VesselOwner,
            vesselRecord.VesselOperator,
            vesselRecord.Measurements.Length,
            vesselRecord.Measurements.Beam,
            vesselRecord.Measurements.Draft,
            new VesselTypeDto(
                vesselRecord.VesselType.Name,
                vesselRecord.VesselType.Description,
                vesselRecord.VesselType.Capacity,
                vesselRecord.VesselType.Dimensions.MaxNumberOfRows,
                vesselRecord.VesselType.Dimensions.MaxNumberOfBays,
                vesselRecord.VesselType.Dimensions.MaxNumberOfTiers
            ));
    }
}