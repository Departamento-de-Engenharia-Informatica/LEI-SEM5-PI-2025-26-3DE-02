using Domain.Staff;
using Domain.Shared;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Staff;

public class QualificationRepository : BaseRepository<Qualification, QualificationId>, IQualificationRepository
{
    private readonly ApplicationDbContext _context;
    public QualificationRepository(ApplicationDbContext context) : base(context.Qualifications)
    {
        _context = context;
    }

    public async Task<Qualification?> GetByCodeAsync(string code)
    {
        return await DbSet.FirstOrDefaultAsync(q => q.Code == code);
    }

    public async Task<List<Qualification>> SearchAsync(string? code, string? name)
    {
        var query = DbSet.AsQueryable();
        if (!string.IsNullOrWhiteSpace(code))
            query = query.Where(q => q.Code.Contains(code));
        if (!string.IsNullOrWhiteSpace(name))
            query = query.Where(q => q.Name.Contains(name));
        return await query.ToListAsync();
    }



    public async Task UpdateAsync(Qualification qualification)
    {
        DbSet.Update(qualification);
        // UnitOfWork at service layer owns transactions/commits
    }

    public async Task<bool> CodeExistsAsync(string code)
    {
        return await DbSet.AnyAsync(q => q.Code == code);
    }
}