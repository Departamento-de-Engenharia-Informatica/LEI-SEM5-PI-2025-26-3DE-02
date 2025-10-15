using Domain.Vessel;
using Domain.Common;
using Application.Vessel.Dtos;
using Domain.ShippingAgent;
using Application.ShippingAgent.Dtos;

namespace Application.Vessel;

public class VesselRecordService(
    IVesselRecordRepository vesselRecordRepository,
    IVesselTypeRepository vesselTypeRepository,
    IOrganizationRepository organizationRepository) : IVesselRecordService
{
    public async Task<List<VesselRecordDto>> GetVesselRecords()
    {
        var records = await vesselRecordRepository.GetVesselRecords();

        return records.Select(r => new VesselRecordDto(
            r.ImoNumber.Value,
            r.Name!,
            new OrganizationDto(
                r.VesselOwner.Id,
                r.VesselOwner.LegalName,
                r.VesselOwner.AlternativeName,
                r.VesselOwner.Address,
                r.VesselOwner.TaxNumber.Value),
            new VesselTypeDto(
                r.VesselType.Name,
                r.VesselType.Description,
                r.VesselType.Capacity,
                r.VesselType.Dimensions.MaxNumberOfRows,
                r.VesselType.Dimensions.MaxNumberOfBays,
                r.VesselType.Dimensions.MaxNumberOfTiers
            ))).ToList();
    }

    public async Task<VesselRecordDto> GetVesselRecordByImo(string imo)
    {
        var result = await vesselRecordRepository.GetVesselRecordByImo(imo);
        if (result is null) throw new NotFoundHttpException("Vessel Record not found");

        return new VesselRecordDto(
            result.ImoNumber.Value,
            result.Name!,
            new OrganizationDto(
                result.VesselOwner.Id,
                result.VesselOwner.LegalName,
                result.VesselOwner.AlternativeName,
                result.VesselOwner.Address,
                result.VesselOwner.TaxNumber.Value),
            new VesselTypeDto(
                result.VesselType.Name,
                result.VesselType.Description,
                result.VesselType.Capacity,
                result.VesselType.Dimensions.MaxNumberOfRows,
                result.VesselType.Dimensions.MaxNumberOfBays,
                result.VesselType.Dimensions.MaxNumberOfTiers
            ));
    }

    public async Task<List<VesselRecordDto>> SearchVesselRecords(string? imoOrNameOrOperator)
    {
        var records = await vesselRecordRepository.SearchVesselRecords(imoOrNameOrOperator);

        return records.Select(r => new VesselRecordDto(
            r.ImoNumber.Value,
            r.Name!,
            new OrganizationDto(
                r.VesselOwner.Id,
                r.VesselOwner.LegalName,
                r.VesselOwner.AlternativeName,
                r.VesselOwner.Address,
                r.VesselOwner.TaxNumber.Value),
            new VesselTypeDto(
                r.VesselType.Name,
                r.VesselType.Description,
                r.VesselType.Capacity,
                r.VesselType.Dimensions.MaxNumberOfRows,
                r.VesselType.Dimensions.MaxNumberOfBays,
                r.VesselType.Dimensions.MaxNumberOfTiers
            ))).ToList();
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

        return new VesselRecordDto(
            vesselRecord.ImoNumber.Value,
            vesselRecord.Name!,
            new OrganizationDto(
                owner.Id,
                owner.LegalName,
                owner.AlternativeName,
                owner.Address,
                owner.TaxNumber.Value),
            new VesselTypeDto(
                vesselType.Name,
                vesselType.Description,
                vesselType.Capacity,
                vesselType.Dimensions.MaxNumberOfRows,
                vesselType.Dimensions.MaxNumberOfBays,
                vesselType.Dimensions.MaxNumberOfTiers
            ));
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

        await vesselRecordRepository.SaveChangesAsync();

        return new VesselRecordDto(
            vesselRecord.ImoNumber.Value,
            vesselRecord.Name!,
            new OrganizationDto(
                owner.Id,
                owner.LegalName,
                owner.AlternativeName,
                owner.Address,
                owner.TaxNumber.Value),
            new VesselTypeDto(
                vesselType.Name,
                vesselType.Description,
                vesselType.Capacity,
                vesselType.Dimensions.MaxNumberOfRows,
                vesselType.Dimensions.MaxNumberOfBays,
                vesselType.Dimensions.MaxNumberOfTiers
            )
        );
    }
}