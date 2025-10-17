using Domain.Vessel;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Vessel;

public class VesselTypeRepository(ApplicationDbContext context)
    : BaseRepository<VesselType, VesselTypeId>(context.VesselTypes), IVesselTypeRepository
{
    private readonly ApplicationDbContext _context = context ?? throw new ArgumentNullException(nameof(context));

    public async Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription)
    {
        if (string.IsNullOrWhiteSpace(nameOrDescription))
            return await _context.VesselTypes.ToListAsync();

        var searchTerm = nameOrDescription.ToLower();

        return await _context.VesselTypes
            .Where(vt =>
                (vt.Name.ToLower().Contains(searchTerm)) ||
                (vt.Description.ToLower().Contains(searchTerm)))
            .ToListAsync();
    }

    public async Task<bool> VesselTypeExists(string name, string description)
    {
        return await _context.VesselTypes.AnyAsync(vt => vt.Name == name || vt.Description == description);
    }

    public async Task<bool> VesselTypeExists(VesselTypeId id, string name, string description)
    {
        return await _context.VesselTypes.AnyAsync(vt =>
            vt.Id != id && (vt.Name == name || vt.Description == description));
    }
}