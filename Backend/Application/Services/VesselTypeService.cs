using System.Formats.Tar;
using System.Threading.Tasks;
using Backend.Domain.Interfaces;
using Backend.Infrastructure.Persistence;
using Backend.Domain.Entities.Vessels;
using Microsoft.EntityFrameworkCore;
using Backend.Application.Contracts.DTO;
using Backend.Application.Contracts.Interfaces;

namespace Backend.Application.Services;

public class VesselTypeService(IVesselTypeRepository vesselTypeRepository) : IVesselTypeService
{
    private readonly IVesselTypeRepository _vesselTypeRepository = vesselTypeRepository;

    public async Task<List<VesselType>> GetVesselTypes()
    {
        return await _vesselTypeRepository.GetVesselTypes();
    }

    public async Task<VesselType?> GetVesselTypeById(int id)
    {
        var vesselType = await _vesselTypeRepository.GetVesselTypeById(id);
        if (vesselType == null)
            return null;

        return vesselType;
    }

    public async Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription)
    {
        return await _vesselTypeRepository.SearchVesselTypes(nameOrDescription);
    }

    public async Task<VesselType?> RegisterVesselType(CreatingVesselTypeDTO newVesselType)
    {
        if (newVesselType is null)
            return null;

        var exists = await _vesselTypeRepository.VesselTypeExists(newVesselType.Name, newVesselType.Description);
        if (exists) return null;

        var vesseltype = new VesselType(
            newVesselType.Name,
            newVesselType.Description,
            newVesselType.Capacity,
            newVesselType.MaxNumberOfRows,
            newVesselType.MaxNumberOfBays,
            newVesselType.MaxNumberOfTiers
        );

        await _vesselTypeRepository.RegisterVesselType(vesseltype);

        return vesseltype;
    }

    public async Task<VesselTypeDTO?> UpdateVesselType(int id, VesselTypeDTO dto)
    {
        var vesselType = await _vesselTypeRepository.GetVesselTypeById(id);
        if (vesselType is null)
            return null;

        vesselType.Update(dto.Name, dto.Description, dto.Capacity, dto.MaxNumberOfRows,
            dto.MaxNumberOfBays, dto.MaxNumberOfTiers);

        await _vesselTypeRepository.SaveChangesAsync();

        return new VesselTypeDTO(
            vesselType.Name!,
            vesselType.Description!,
            vesselType.Capacity,
            vesselType.MaxNumberOfRows,
            vesselType.MaxNumberOfBays,
            vesselType.MaxNumberOfTiers
        );
    }
}