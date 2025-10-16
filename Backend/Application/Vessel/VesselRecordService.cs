using Domain.Vessel;
using Domain.Common;
using Application.Vessel.Dtos;
using Domain.ShippingAgent;
using Application.ShippingAgent.Dtos;
using Domain.Shared;

namespace Application.Vessel;

public class VesselRecordService(
    IVesselRecordRepository vesselRecordRepository,
    IVesselTypeRepository vesselTypeRepository,
    IOrganizationRepository organizationRepository,
    IUnitOfWork unitOfWork) : IVesselRecordService
{
    public async Task<List<VesselRecordDto>> GetVesselRecords()
    {
        var records = await vesselRecordRepository.GetVesselRecords();
        return records.Select(MapToDto).ToList();
    }

    public async Task<VesselRecordDto> GetVesselRecordByImo(string imo)
    {
        var result = await vesselRecordRepository.GetVesselRecordByImo(imo);
        return result is null ? throw new NotFoundHttpException("Vessel Record not found") : MapToDto(result);
    }

    public async Task<List<VesselRecordDto>> SearchVesselRecords(string? imoOrNameOrOperator)
    {
        var records = await vesselRecordRepository.SearchVesselRecords(imoOrNameOrOperator);
        return records.Select(MapToDto).ToList();
    }

    public async Task<VesselRecordDto?> RegisterVesselRecord(CreateVesselRecordDto newVesselRecord)
    {
        var vesselType = await vesselTypeRepository.GetVesselTypeById(newVesselRecord.VesselTypeId);
        if (vesselType is null) throw new NotFoundHttpException("Vessel type not found");

        var owner = await organizationRepository.GetOrganizationById(newVesselRecord.OwnerId);
        if (owner is null) throw new NotFoundHttpException("Owner not found");

        var imo = new Imo(newVesselRecord.ImoNumber);
        var exists = await vesselRecordRepository.VesselRecordExists(imo.Value, newVesselRecord.Name, null);
        if (exists) throw new ConflictHttpException("Vessel record with the same IMO Number or name already exists");

        var vesselRecord = new VesselRecord(
            imo,
            newVesselRecord.Name,
            newVesselRecord.VesselTypeId,
            newVesselRecord.OwnerId);

        await vesselRecordRepository.RegisterVesselRecord(vesselRecord);
        await unitOfWork.CommitAsync();
        
        var savedVesselRecord = await vesselRecordRepository.GetVesselRecordByImo(imo.Value);
        return savedVesselRecord is null ? throw new NotFoundHttpException("Vessel record not found") : MapToDto(savedVesselRecord);
    }

    public async Task<VesselRecordDto?> UpdateVesselRecord(string imo, UpdateVesselRecordDto dto)
    {
        var vesselRecord = await vesselRecordRepository.GetVesselRecordByImo(imo);
        if (vesselRecord is null) throw new NotFoundHttpException("Vessel record not found");

        var exists = await vesselRecordRepository.VesselRecordExists(imo, dto.Name, vesselRecord.ImoNumber.Value);
        if (exists)
            throw new ConflictHttpException("Vessel record with the same IMO Number or name already exists");

        var vesselType = await vesselTypeRepository.GetVesselTypeById(dto.VesselTypeId);
        if (vesselType is null) throw new NotFoundHttpException("Vessel type not found");

        var owner = await organizationRepository.GetOrganizationById(dto.OwnerId);
        if (owner is null) throw new NotFoundHttpException("Owner not found");

        vesselRecord.Update(
            dto.Name,
            dto.VesselTypeId,
            dto.OwnerId);

        await unitOfWork.CommitAsync();

        var savedVesselRecord = await vesselRecordRepository.GetVesselRecordByImo(imo);
        return savedVesselRecord is null ? throw new NotFoundHttpException("Vessel record not found") : MapToDto(savedVesselRecord);
    }

    private static VesselRecordDto MapToDto(VesselRecord vesselRecord)
    {
        return new VesselRecordDto(
            vesselRecord.ImoNumber.Value,
            vesselRecord.Name!,
            new OrganizationDto(
                vesselRecord.VesselOwner.Id,
                vesselRecord.VesselOwner.LegalName,
                vesselRecord.VesselOwner.AlternativeName,
                vesselRecord.VesselOwner.Address,
                vesselRecord.VesselOwner.TaxNumber.Value),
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