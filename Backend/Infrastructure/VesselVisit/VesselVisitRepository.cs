using Domain.VesselVisit;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.VesselVisit;

public class VesselVisitRepository : IVesselVisitRepository
{
    private readonly ApplicationDbContext _context;

    public VesselVisitRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<Domain.VesselVisit.VesselVisit?> GetByIdAsync(int id)
    {
        return await _context.VesselVisits
            .Include(v => v.CrewMembers)
            .Include(v => v.CargoManifests)
                .ThenInclude(m => m.Containers)
            .FirstOrDefaultAsync(v => v.Id == id);
    }

    public async Task<IEnumerable<Domain.VesselVisit.VesselVisit>> GetAllAsync()
    {
        return await _context.VesselVisits
            .Include(v => v.CrewMembers)
            .Include(v => v.CargoManifests)
                .ThenInclude(m => m.Containers)
            .ToListAsync();
    }

    public async Task<IEnumerable<Domain.VesselVisit.VesselVisit>> GetByImoNumberAsync(string imoNumber)
    {
        return await _context.VesselVisits
            .Include(v => v.CrewMembers)
            .Include(v => v.CargoManifests)
                .ThenInclude(m => m.Containers)
            .Where(v => v.ImoNumber == imoNumber)
            .ToListAsync();
    }

    public async Task<IEnumerable<Domain.VesselVisit.VesselVisit>> GetByStatusAsync(VesselVisitStatus status)
    {
        return await _context.VesselVisits
            .Include(v => v.CrewMembers)
            .Include(v => v.CargoManifests)
                .ThenInclude(m => m.Containers)
            .Where(v => v.Status == status)
            .ToListAsync();
    }

    public async Task<IEnumerable<Domain.VesselVisit.VesselVisit>> GetByRepresentativeAsync(int representativeId)
    {
        return await _context.VesselVisits
            .Include(v => v.CrewMembers)
            .Include(v => v.CargoManifests)
                .ThenInclude(m => m.Containers)
            .Where(v => v.CreatedBy == representativeId)
            .OrderByDescending(v => v.CreatedAt)
            .ToListAsync();
    }

    public async Task<Domain.VesselVisit.VesselVisit> AddAsync(Domain.VesselVisit.VesselVisit vesselVisit)
    {
        await _context.VesselVisits.AddAsync(vesselVisit);
        await _context.SaveChangesAsync();
        return vesselVisit;
    }

    public async Task UpdateAsync(Domain.VesselVisit.VesselVisit vesselVisit)
    {
        _context.VesselVisits.Update(vesselVisit);
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(int id)
    {
        var vesselVisit = await GetByIdAsync(id);
        if (vesselVisit != null)
        {
            _context.VesselVisits.Remove(vesselVisit);
            await _context.SaveChangesAsync();
        }
    }

    public async Task<bool> ExistsAsync(int id)
    {
        return await _context.VesselVisits.AnyAsync(v => v.Id == id);
    }
}
