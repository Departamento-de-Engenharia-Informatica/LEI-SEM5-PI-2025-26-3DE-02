using Application.Vessel.Dtos;
using Domain.Common;
using Domain.Vessel;

namespace Application.Vessel;

public class VesselTypeService(IVesselTypeRepository vesselTypeRepository) : IVesselTypeService
{
    public async Task<List<VesselType>> GetVesselTypes()
    {
        return await vesselTypeRepository.GetVesselTypes();
    }

    public async Task<VesselType> GetVesselTypeById(int id)
    {
        var result = await vesselTypeRepository.GetVesselTypeById(id);

        return result ?? throw new NotFoundHttpException("Vessel Type not found");
    }

    public async Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription)
    {
        return await vesselTypeRepository.SearchVesselTypes(nameOrDescription);
    }

    public async Task<VesselType?> RegisterVesselType(CreateVesselTypeDto newVesselType)
    {
        var exists = await vesselTypeRepository.VesselTypeExists(newVesselType.Name, newVesselType.Description);
        if (exists) throw new AlreadyExistHttpException("Vessel type with the same name or description already exists");

        var vesselType = new VesselType(
            newVesselType.Name,
            newVesselType.Description,
            newVesselType.Capacity,
            newVesselType.MaxNumberOfRows,
            newVesselType.MaxNumberOfBays,
            newVesselType.MaxNumberOfTiers);

        await vesselTypeRepository.RegisterVesselType(vesselType);

        return vesselType;
    }

    public async Task<VesselTypeDto?> UpdateVesselType(int id, UpdateVesselTypeDto dto)
    {
        var vesselType = await vesselTypeRepository.GetVesselTypeById(id);
        var exists = await vesselTypeRepository.VesselTypeExists(id, dto.Name, dto.Description);
        if (exists  || vesselType is null) throw new NotFoundHttpException("Vessel type with the same name or description already exists or invalid data");

        vesselType.Update(
            dto.Name, 
            dto.Description, 
            dto.Capacity,
            dto.MaxNumberOfRows,
            dto.MaxNumberOfBays, 
            dto.MaxNumberOfTiers);

        await vesselTypeRepository.SaveChangesAsync();

        return new VesselTypeDto(
            vesselType.Name!,
            vesselType.Description!,
            vesselType.Capacity,
            vesselType.MaxNumberOfRows,
            vesselType.MaxNumberOfBays,
            vesselType.MaxNumberOfTiers
        );
    }
}