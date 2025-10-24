using Domain.VesselVisit;
using Microsoft.EntityFrameworkCore;
using Domain.ShippingAgent;

namespace Infrastructure.VesselVisit;

public class VesselVisitRepository(ApplicationDbContext context)
    : BaseRepository<Domain.VesselVisit.VesselVisit, VesselVisitId>(context.VesselVisits), IVesselVisitRepository
{
    private readonly ApplicationDbContext _context = context ?? throw new ArgumentNullException(nameof(context));
    
    protected override IQueryable<Domain.VesselVisit.VesselVisit> ApplyIncludes(IQueryable<Domain.VesselVisit.VesselVisit> query)
    {
        return query
            .Include(v => v.CargoManifests)
                .ThenInclude(m => m.Containers);
    }

    public async Task<IEnumerable<Domain.VesselVisit.VesselVisit>> GetByImoNumberAsync(string imoNumber)
    {
        return await ApplyIncludes(_context.VesselVisits)
            .Where(v => v.ImoNumber == imoNumber)
            .ToListAsync();
    }

    public async Task<IEnumerable<Domain.VesselVisit.VesselVisit>> GetByStatusAsync(VesselVisitStatus status)
    {
        return await ApplyIncludes(_context.VesselVisits)
            .Where(v => v.Status == status)
            .ToListAsync();
    }

    public async Task<IEnumerable<Domain.VesselVisit.VesselVisit>> GetByRepresentativeAsync(int representativeId)
    {
        return await ApplyIncludes(_context.VesselVisits)
            .Where(v => v.CreatedBy == representativeId)
            .OrderByDescending(v => v.CreatedAt)
            .ToListAsync();
    }
    
    public async Task<IEnumerable<Domain.VesselVisit.VesselVisit>> GetByTimeAsync(DateTime from, DateTime to)
    {
        return await ApplyIncludes(_context.VesselVisits)
            .Where(v => v.CreatedAt >= from && v.CreatedAt <= to || v.UpdatedAt >= from && v.UpdatedAt <= to)
            .ToListAsync();
    }
    
    public async Task<IEnumerable<Domain.VesselVisit.VesselVisit>> GetByRepresentativeOrganizationAsync(CitizenId representativeId)
    {
        var organizationId = await _context.Representatives
            .Where(r => r.Id == representativeId)
            .Select(r => r.ShippingAgentOrganizationId)
            .FirstOrDefaultAsync();
        if (organizationId is null) return [];

        var representativeIds = await _context.Representatives
            .Where(r => r.ShippingAgentOrganizationId == organizationId)
            .Select(r => r.Id.AsInt())
            .ToListAsync();
        
        var vesselVisits = await ApplyIncludes(_context.VesselVisits)
            .Where(v => representativeIds.Contains(v.CreatedBy))
            .ToListAsync();

        return vesselVisits;
    }

    public async Task<bool> ExistsAsync(VesselVisitId id)
    {
        return await _context.VesselVisits.AnyAsync(v => v.Id == id);
    }
}