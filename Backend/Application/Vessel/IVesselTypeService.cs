using Application.Vessel.Dtos;
using Domain.Vessel;

namespace Application.Vessel;

public interface IVesselTypeService
{
    Task<List<VesselTypeResponseDto>> GetVesselTypes();
    Task<VesselTypeResponseDto> GetVesselTypeById(VesselTypeId id);
    Task<List<VesselTypeResponseDto>> SearchVesselTypes(string? nameOrDescription);
    Task<VesselTypeResponseDto?> RegisterVesselType(CreateVesselTypeDto newVesselType);
    Task<VesselTypeResponseDto?> UpdateVesselType(VesselTypeId id, UpdateVesselTypeDto dto);
}