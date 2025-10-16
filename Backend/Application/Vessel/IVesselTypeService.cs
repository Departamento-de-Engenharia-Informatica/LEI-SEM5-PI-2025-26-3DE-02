using Application.Vessel.Dtos;
using Domain.Vessel;

namespace Application.Vessel;

public interface IVesselTypeService
{
    Task<List<VesselTypeResponseDto>> GetVesselTypes();
    Task<VesselTypeDto> GetVesselTypeById(int id);
    Task<List<VesselTypeResponseDto>> SearchVesselTypes(string? nameOrDescription);
    Task<VesselTypeResponseDto?> RegisterVesselType(CreateVesselTypeDto newVesselType);
    Task<VesselTypeDto?> UpdateVesselType(int id, UpdateVesselTypeDto dto);
}