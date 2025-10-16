using Application.Vessel.Dtos;
using Domain.Common;
using Domain.Shared;
using Domain.Vessel;

namespace Application.Vessel;

public class VesselTypeService(
    IVesselTypeRepository vesselTypeRepository,
    IUnitOfWork unitOfWork) : IVesselTypeService
{
    public async Task<List<VesselTypeResponseDto>> GetVesselTypes()
    {
        var vesselTypes = await vesselTypeRepository.GetVesselTypes();
        return vesselTypes.Select(MapToResponseDto).ToList();
    }

    public async Task<VesselTypeDto> GetVesselTypeById(int id)
    {
        var result = await vesselTypeRepository.GetVesselTypeById(id);
        return result is null ? throw new NotFoundHttpException("Vessel Type not found") : MapToDto(result);
    }

    public async Task<List<VesselTypeResponseDto>> SearchVesselTypes(string? nameOrDescription)
    {
        var vesselTypes = await vesselTypeRepository.SearchVesselTypes(nameOrDescription);
        return vesselTypes.Select(MapToResponseDto).ToList();
    }

    public async Task<VesselTypeResponseDto?> RegisterVesselType(CreateVesselTypeDto newVesselType)
    {
        var exists = await vesselTypeRepository.VesselTypeExists(newVesselType.Name, newVesselType.Description);
        if (exists) throw new ConflictHttpException("Vessel type with the same name or description already exists");

        var dimensions = new VesselDimensions(
            newVesselType.MaxNumberOfRows,
            newVesselType.MaxNumberOfBays,
            newVesselType.MaxNumberOfTiers);

        var vesselType = new VesselType(
            newVesselType.Name,
            newVesselType.Description,
            newVesselType.Capacity,
            dimensions);

        await vesselTypeRepository.RegisterVesselType(vesselType);
        await unitOfWork.CommitAsync();

        return MapToResponseDto(vesselType);
    }

    public async Task<VesselTypeDto?> UpdateVesselType(int id, UpdateVesselTypeDto dto)
    {
        var vesselType = await vesselTypeRepository.GetVesselTypeById(id);
        if (vesselType is null) throw new NotFoundHttpException("Vessel type not found");

        var exists = await vesselTypeRepository.VesselTypeExists(id, dto.Name, dto.Description);
        if (exists) throw new ConflictHttpException("Vessel type with the same name or description already exists");

        var dimensions = new VesselDimensions(
            dto.MaxNumberOfRows,
            dto.MaxNumberOfBays,
            dto.MaxNumberOfTiers);

        vesselType.Update(
            dto.Name,
            dto.Description,
            dto.Capacity,
            dimensions);

        await unitOfWork.CommitAsync();

        return MapToDto(vesselType);
    }

    private static VesselTypeDto MapToDto(VesselType vesselType)
    {
        return new VesselTypeDto(
            vesselType.Name,
            vesselType.Description,
            vesselType.Capacity,
            vesselType.Dimensions.MaxNumberOfRows,
            vesselType.Dimensions.MaxNumberOfBays,
            vesselType.Dimensions.MaxNumberOfTiers
        );
    }
    
    private static VesselTypeResponseDto MapToResponseDto(VesselType vesselType)
    {
        return new VesselTypeResponseDto(
            vesselType.Id,
            vesselType.Name,
            vesselType.Description,
            vesselType.Capacity,
            vesselType.Dimensions.MaxNumberOfRows,
            vesselType.Dimensions.MaxNumberOfBays,
            vesselType.Dimensions.MaxNumberOfTiers
        );
    }
}