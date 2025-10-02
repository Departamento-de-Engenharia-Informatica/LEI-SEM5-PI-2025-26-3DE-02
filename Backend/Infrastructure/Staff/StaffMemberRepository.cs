using Domain.Staff;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Staff;

public class StaffMemberRepository : IStaffMemberRepository
{
    private readonly ApplicationDbContext _context;
    public StaffMemberRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task SaveAsync(StaffMember staffMember)
    {
        _context.StaffMembers.Add(staffMember);
        await _context.SaveChangesAsync();
    }

    public async Task<StaffMember?> FindByIdAsync(string id)
    {
        return await _context.StaffMembers.FindAsync(id);
    }

    public async Task<IEnumerable<StaffMember>> FindAllAsync(StaffMemberFilter filter)
    {
        var query = _context.StaffMembers.AsQueryable();
        var id = filter.Id;
        var name = filter.Name;
        var status = filter.Status;

        if (!string.IsNullOrWhiteSpace(id))
            query = query.Where(s => s.Id == id);
        if (!string.IsNullOrWhiteSpace(name))
            query = query.Where(s => s.ShortName != null && s.ShortName.Contains(name));
        if (status.HasValue)
            query = query.Where(s => s.Status == status.Value);
        // Qualification filter removed
        return await query.ToListAsync();
    }

    public async Task UpdateAsync(StaffMember staffMember)
    {
        _context.StaffMembers.Update(staffMember);
        await _context.SaveChangesAsync();
    }
}