namespace Infrastructure.Vessel;

using Domain.Vessel;
using Microsoft.EntityFrameworkCore;

public class VesselRecordRepository(ApplicationDbContext context) : IVesselRecordRepository
{
    public async Task<List<VesselRecord>> GetVesselRecords()
    {
        return await context.VesselRecords
            .Include(v => v.VesselType)
            .Include(v => v.VesselOwner)
            .ToListAsync();
    }

    public async Task<VesselRecord?> GetVesselRecordByImo(string imoNumber)
    {
        var imo = Imo.FromString(imoNumber);
        return await context.VesselRecords
            .Include(v => v.VesselType)
            .Include(v => v.VesselOwner)
            .FirstOrDefaultAsync(v => v.ImoNumber == imo);
    }

    public async Task<List<VesselRecord>> SearchVesselRecords(string? imoOrNameOrOperator)
    {
        if (string.IsNullOrWhiteSpace(imoOrNameOrOperator))
            return await context.VesselRecords
                .Include(v => v.VesselType)
                .Include(v => v.VesselOwner)
                .ToListAsync();

        var searchTerm = imoOrNameOrOperator.ToLower();
        
        var nameOwnerResults = await context.VesselRecords
            .Where(vt =>
                (vt.Name != null && vt.Name.ToLower().Contains(searchTerm)) ||
                (vt.VesselOwnerId.ToLower().Contains(searchTerm)) ||
                vt.VesselOwner.LegalName.ToLower().Contains(searchTerm) ||
                vt.VesselOwner.AlternativeName.ToLower().Contains(searchTerm))
            .Include(v => v.VesselType)
            .Include(v => v.VesselOwner)
            .ToListAsync();
        
        var allRecords = await context.VesselRecords
            .Include(v => v.VesselType)
            .Include(v => v.VesselOwner)
            .ToListAsync();

        var imoResults = allRecords
            .Where(vt => vt.ImoNumber.Value.ToLower().Contains(searchTerm))
            .ToList();
        
        return nameOwnerResults.Union(imoResults).DistinctBy(v => v.ImoNumber).ToList();
    }
    
    public async Task RegisterVesselRecord(VesselRecord vesselRecord)
    {
        context.VesselRecords.Add(vesselRecord);
        await context.SaveChangesAsync();
    }

    public async Task SaveChangesAsync()
    {
        await context.SaveChangesAsync();
    }

    public async Task<bool> VesselRecordExists(string imoNumber, string name, string? currentImoNumber = null)
    {
        var imo = Imo.FromString(imoNumber);
        return await context.VesselRecords.AnyAsync(v =>
        (v.ImoNumber == imo || v.Name == name) &&
        (currentImoNumber == null || v.ImoNumber != Imo.FromString(currentImoNumber)));
    }
}