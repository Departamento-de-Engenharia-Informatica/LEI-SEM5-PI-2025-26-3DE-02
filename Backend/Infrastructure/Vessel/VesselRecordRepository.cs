namespace Infrastructure.Vessel;

using Domain.Vessel;
using Microsoft.EntityFrameworkCore;
using Domain.ShippingAgent;

public class VesselRecordRepository(ApplicationDbContext context)
    : BaseRepository<VesselRecord, Imo>(context.VesselRecords), IVesselRecordRepository
{
    private readonly ApplicationDbContext _context = context ?? throw new ArgumentNullException(nameof(context));
    
    protected override IQueryable<VesselRecord> ApplyIncludes(IQueryable<VesselRecord> query)
    {
        return query
            .Include(v => v.VesselType);
    }
    
    public async Task<List<VesselRecord>> SearchVesselRecords(string? imoOrNameOrOperator)
    {
        if (string.IsNullOrWhiteSpace(imoOrNameOrOperator))
            return await context.VesselRecords
                .Include(v => v.VesselType)
                .ToListAsync();

        var searchTerm = imoOrNameOrOperator.ToLower();

        var nameOwnerResults = await context.VesselRecords
            .Where(vt =>
                (vt.Name != null && vt.Name.ToLower().Contains(searchTerm)) ||
                (vt.VesselOperator.ToLower().Contains(searchTerm)))
            .Include(v => v.VesselType)
            .ToListAsync();

        var allRecords = await context.VesselRecords
            .Include(v => v.VesselType)
            .ToListAsync();

        var imoResults = allRecords
            .Where(vt => vt.Id.Value.ToLower().Contains(searchTerm))
            .ToList();

        return nameOwnerResults.Union(imoResults).DistinctBy(v => v.Id).ToList();
    }

    public async Task<bool> VesselRecordExists(Imo imoNumber, string name, string? currentImoNumber = null)
    {
        return await _context.VesselRecords.AnyAsync(v =>
        (v.Id == imoNumber || v.Name == name) &&
        (currentImoNumber == null || v.Id != Imo.FromString(currentImoNumber)));
    }
}