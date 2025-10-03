namespace Infrastructure.Vessel;

using Domain.Vessel;
using Microsoft.EntityFrameworkCore;

public class VesselRecordRepository(ApplicationDbContext context) : IVesselRecordRepository
{
    public async Task<List<VesselRecord>> GetVesselRecords()
    {
        return await context.VesselRecords
            .Include(v => v.VesselType)
            .ToListAsync();
    }

    public async Task<VesselRecord?> GetVesselRecordByImo(string imoNumber)
    {
        try
        {
            var imo = Imo.FromString(imoNumber);
            return await context.VesselRecords
                .Include(v => v.VesselType)
                .FirstOrDefaultAsync(v => v.ImoNumber == imo);
        }
        catch (ArgumentException)
        {
            return null;
        }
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
                (vt.VesselOwner!= null && vt.VesselOwner.ToLower().Contains(searchTerm)))
            .Include(v => v.VesselType)
            .ToListAsync();
        
        var allRecords = await context.VesselRecords
            .Include(v => v.VesselType)
            .ToListAsync();

        var imoResults = allRecords
            .Where(vt => vt.ImoNumber != null && vt.ImoNumber.Value.ToLower().Contains(searchTerm))
            .ToList();
        
        return nameOwnerResults.Union(imoResults).DistinctBy(v => v.Id).ToList();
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