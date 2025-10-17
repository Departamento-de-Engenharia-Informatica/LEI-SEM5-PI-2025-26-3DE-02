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
            .Include(v => v.VesselType)
            .Include(v => v.VesselOwner);
    }

    public async Task<List<VesselRecord>> SearchVesselRecords(string? imoOrNameOrOperator)
    {
        if (string.IsNullOrWhiteSpace(imoOrNameOrOperator))
            return await _context.VesselRecords
                .Include(v => v.VesselType)
                .Include(v => v.VesselOwner)
                .ToListAsync();

        var searchTerm = imoOrNameOrOperator.ToLower();

        Imo? searchImo = null;
        OrganizationId? searchOrgId = null;
    
        try
        {
            searchImo = Imo.FromString(searchTerm);
        }
        catch { /* Ignore if IMO is invalid */ }
    
        try
        {
            searchOrgId = new OrganizationId(searchTerm);
        }
        catch { /* Ignore is OrganizationId is invalid */ }

        return await _context.VesselRecords
            .Where(vt =>
                (vt.Name != null && vt.Name.ToLower().Contains(searchTerm)) ||
                vt.VesselOwner.LegalName.ToLower().Contains(searchTerm) ||
                (vt.VesselOwner.AlternativeName.ToLower().Contains(searchTerm)) ||
                (searchImo != null && vt.Id == searchImo) ||
                (searchOrgId != null && vt.VesselOwnerId == searchOrgId))
            .Include(v => v.VesselType)
            .Include(v => v.VesselOwner)
            .Distinct()
            .ToListAsync();
    }



    public async Task<bool> VesselRecordExists(Imo imoNumber, string name, string? currentImoNumber = null)
    {
        return await _context.VesselRecords.AnyAsync(v =>
        (v.Id == imoNumber || v.Name == name) &&
        (currentImoNumber == null || v.Id != Imo.FromString(currentImoNumber)));
    }
}