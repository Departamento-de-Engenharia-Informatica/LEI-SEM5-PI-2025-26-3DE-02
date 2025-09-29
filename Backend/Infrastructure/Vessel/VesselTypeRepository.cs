using Domain.Vessel;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Vessel;

public class VesselTypeRepository(ApplicationDbContext context) : IVesselTypeRepository
{
    public async Task<List<VesselType>> GetVesselTypes()
    {
        return await context.VesselTypes.ToListAsync();
    }

    public async Task<VesselType?> GetVesselTypeById(int id)
    {
        return await context.VesselTypes.FindAsync(id);
    }

    public async Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription)
    {
        if (string.IsNullOrWhiteSpace(nameOrDescription))
            return await context.VesselTypes.ToListAsync();

        var searchTerm = nameOrDescription.ToLower();
        
        return await context.VesselTypes
            .Where(vt =>
                (vt.Name != null && vt.Name.ToLower().Contains(searchTerm)) ||
                (vt.Description != null && vt.Description.ToLower().Contains(searchTerm)))
            .ToListAsync();
    }

    public async Task RegisterVesselType(VesselType vesselType)
    {
        context.VesselTypes.Add(vesselType);
        await context.SaveChangesAsync();
    }

    public async Task SaveChangesAsync()
    {
        await context.SaveChangesAsync();
    }

    public async Task<bool> VesselTypeExists(string name, string description)
    {
        return await context.VesselTypes.AnyAsync(vt => vt.Name == name || vt.Description == description);
    }

    public async Task<bool> VesselTypeExists(int id, string name, string description)
    {
        return await context.VesselTypes.AnyAsync(vt => vt.Id != id && (vt.Name == name || vt.Description == description));
    }
}