using Domain.Staff;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Staff;

public class StaffMemberRepository : BaseRepository<StaffMember, StaffMemberId>, IStaffMemberRepository
{
    public StaffMemberRepository(ApplicationDbContext context)
        : base(context.StaffMembers)
    {
    }

    public async Task SaveAsync(StaffMember staffMember)
    {
        // AddAsync from BaseRepository returns the entity and is awaited
        await AddAsync(staffMember);
    }

    public async Task<StaffMember?> FindByIdAsync(Domain.Staff.StaffMemberId id)
    {
        // Use base GetByIdAsync which delegates to the DbSet and ApplyIncludes
        return await GetByIdAsync(id);
    }

    public async Task<IEnumerable<StaffMember>> FindAllAsync(StaffMemberFilter filter)
    {
        var query = Query();
        var id = filter.Id;
        var name = filter.Name;
        var status = filter.Status;

        if (id is not null)
        {
            query = query.Where(s => s.Id == id);
        }
        if (!string.IsNullOrWhiteSpace(name))
            query = query.Where(s => s.ShortName != null && s.ShortName.Contains(name));
        if (status.HasValue)
            query = query.Where(s => s.Status == status.Value);
        // Qualification filter removed
        return await query.ToListAsync();
    }

    public Task UpdateAsync(StaffMember staffMember)
    {
        DbSet.Update(staffMember);
        return Task.CompletedTask;
    }
}