using Application.Vessel.Dtos;
using Domain.Vessel;

namespace Application.Vessel;

public interface IVesselTypeService
{
    Task<List<VesselType>> GetVesselTypes();
    Task<VesselType?> GetVesselTypeById(int id);
    Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription);
    Task<VesselType?> RegisterVesselType(CreateVesselTypeDto newVesselType);
    Task<VesselTypeDto?> UpdateVesselType(int id, UpdateVesselTypeDto dto);
}