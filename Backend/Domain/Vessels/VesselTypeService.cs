using System.Formats.Tar;
using System.Threading.Tasks;
using Backend.Domain.Vessels;
using Backend.Infrastructure.Persistence;

using Microsoft.EntityFrameworkCore;

namespace Backend.Domain.Vessels;

public class VesselTypeService(ApplicationDbContext context)
{
    private readonly ApplicationDbContext _context = context;

    public async Task<List<VesselType>> GetVesselTypes()
    {
        return await _context.VesselTypes.ToListAsync();
    }

    public async Task<VesselType?> GetVesselTypeById(int id)
    {
        var vesselType = await _context.VesselTypes.FindAsync(id);
        if (vesselType == null)
            return null;

        return vesselType;
    }

    public async Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription)
    {
        if (string.IsNullOrWhiteSpace(nameOrDescription))
            return await _context.VesselTypes.ToListAsync();

        string searchTerm = nameOrDescription.ToLower();

        var matchingVesselTypes = await _context.VesselTypes
        .Where(vt =>
            (vt.Name != null && vt.Name.ToLower().Contains(searchTerm)) ||
            (vt.Description != null && vt.Description.ToLower().Contains(searchTerm))
        ).ToListAsync();

        return matchingVesselTypes;
    }

    public async Task<VesselType?> RegisterVesselType(CreatingVesselTypeDTO newVesselType)
    {
        if (newVesselType is null)
            return null;

        foreach (var vt in _context.VesselTypes)
        {
            if (vt.Name == newVesselType.Name || vt.Description == newVesselType.Description)
                return null;
        }

        var vesseltype = new VesselType(
            newVesselType.Name,
            newVesselType.Description,
            newVesselType.Capacity,
            newVesselType.MaxNumberOfRows,
            newVesselType.MaxNumberOfBays,
            newVesselType.MaxNumberOfTiers
        );

        _context.VesselTypes.Add(vesseltype);
        await _context.SaveChangesAsync();

        return vesseltype;
    }

    public async Task<VesselTypeDTO?> UpdateVesselType(int id, VesselTypeDTO dto)
    {
        var vesselType = await _context.VesselTypes.FindAsync(id);
        if (vesselType is null)
            return null;

        vesselType.Update(dto.Name, dto.Description, dto.Capacity, dto.MaxNumberOfRows,
            dto.MaxNumberOfBays, dto.MaxNumberOfTiers);

        await _context.SaveChangesAsync();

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