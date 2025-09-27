namespace Backend.Infrastructure.Repositories;

using Microsoft.EntityFrameworkCore;
using Backend.Domain.Entities.Vessels;
using Backend.Domain.Interfaces;
using Backend.Infrastructure.Persistence;

public class VesselTypeRepository : IVesselTypeRepository
{
    private readonly ApplicationDbContext _context;

    public VesselTypeRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<VesselType>> GetVesselTypes()
    {
        return await _context.VesselTypes.ToListAsync();
    }

    public async Task<VesselType?> GetVesselTypeById(int id)
    {
        return await _context.VesselTypes.FindAsync(id);
    }

    public async Task<List<VesselType>> SearchVesselTypes(string? nameOrDescription)
    {
        if (string.IsNullOrWhiteSpace(nameOrDescription))
            return await _context.VesselTypes.ToListAsync();

        string searchTerm = nameOrDescription.ToLower();
        return await _context.VesselTypes
        .Where(vt =>
            (vt.Name != null && vt.Name.ToLower().Contains(searchTerm)) ||
            (vt.Description != null && vt.Description.ToLower().Contains(searchTerm))
        ).ToListAsync();
    }

    public async Task RegisterVesselType(VesselType vesselType)
    {
        _context.VesselTypes.Add(vesselType);
        await _context.SaveChangesAsync();
    }

    public async Task SaveChangesAsync()
    {
        await _context.SaveChangesAsync();
    }

    public async Task<bool> VesselTypeExists(string name, string description)
    {
        return await _context.VesselTypes.AnyAsync(vt => vt.Name == name || vt.Description == description);
    }
}