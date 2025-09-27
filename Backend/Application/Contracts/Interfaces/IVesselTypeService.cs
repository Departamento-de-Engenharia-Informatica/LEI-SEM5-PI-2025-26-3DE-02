namespace Backend.Application.Contracts.Interfaces;

using Backend.Domain.Entities.Vessels;
using Backend.Application.Contracts.DTO;

public interface IVesselTypeService
{
    Task<List<VesselType>> GetVesselTypes();
    Task<VesselType?> GetVesselTypeById(int id);
    Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription);
    Task<VesselType?> RegisterVesselType(CreatingVesselTypeDTO newVesselType);
    Task<VesselTypeDTO?> UpdateVesselType(int id, VesselTypeDTO dto);
}