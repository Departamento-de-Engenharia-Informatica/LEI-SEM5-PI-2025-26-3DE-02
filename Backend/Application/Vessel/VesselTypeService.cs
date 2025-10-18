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
        var vesselTypes = await vesselTypeRepository.GetAllAsync();
        return vesselTypes.Select(MapToDto).ToList();
    }

    public async Task<VesselTypeResponseDto> GetVesselTypeById(VesselTypeId id)
    {
        var result = await vesselTypeRepository.GetByIdAsync(id);
        return result is null ? throw new NotFoundHttpException("Vessel Type not found") : MapToDto(result);
    }

    public async Task<List<VesselTypeResponseDto>> SearchVesselTypes(string? nameOrDescription)
    {
        var vesselTypes = await vesselTypeRepository.SearchVesselTypes(nameOrDescription);
        return vesselTypes.Select(MapToDto).ToList();
    }

    public async Task<VesselTypeResponseDto?> RegisterVesselType(CreateVesselTypeDto newVesselType)
    {
        var exists = await vesselTypeRepository.VesselTypeExists(newVesselType.Name, newVesselType.Description);
        if (exists) throw new ConflictHttpException("Vessel type with the same name or description already exists");

        var dimensions = new VesselDimensions(
            newVesselType.MaxNumberOfRows,
            newVesselType.MaxNumberOfBays,
            newVesselType.MaxNumberOfTiers);
        
        var measurements = new VesselMeasurements(
            newVesselType.Length,
            newVesselType.Beam,
            newVesselType.Draft);

        var vesselType = new VesselType(
            newVesselType.Name,
            newVesselType.Description,
            newVesselType.Capacity,
            dimensions,
            measurements);

        await vesselTypeRepository.AddAsync(vesselType);
        await unitOfWork.CommitAsync();

        return MapToDto(vesselType);
    }

    public async Task<VesselTypeResponseDto?> UpdateVesselType(VesselTypeId id, UpdateVesselTypeDto dto)
    {
        var vesselType = await vesselTypeRepository.GetByIdAsync(id);
        if (vesselType is null) throw new NotFoundHttpException("Vessel type not found");

        var exists = await vesselTypeRepository.VesselTypeExists(id, dto.Name, dto.Description);
        if (exists) throw new ConflictHttpException("Vessel type with the same name or description already exists");

        var dimensions = new VesselDimensions(
            dto.MaxNumberOfRows,
            dto.MaxNumberOfBays,
            dto.MaxNumberOfTiers);
        
        var measurements = new VesselMeasurements(
            dto.Length,
            dto.Beam,
            dto.Draft);

        vesselType.Update(
            dto.Name,
            dto.Description,
            dto.Capacity,
            dimensions,
            measurements);

        await unitOfWork.CommitAsync();

        return MapToDto(vesselType);
    }
    
    private static VesselTypeResponseDto MapToDto(VesselType vesselType)
    {
        return new VesselTypeResponseDto(
            vesselType.Id.AsInt(),
            vesselType.Name,
            vesselType.Description,
            vesselType.Capacity,
            vesselType.Dimensions.MaxNumberOfRows,
            vesselType.Dimensions.MaxNumberOfBays,
            vesselType.Dimensions.MaxNumberOfTiers,
            vesselType.Measurements.Length,
            vesselType.Measurements.Beam,
            vesselType.Measurements.Draft
        );
    }
}