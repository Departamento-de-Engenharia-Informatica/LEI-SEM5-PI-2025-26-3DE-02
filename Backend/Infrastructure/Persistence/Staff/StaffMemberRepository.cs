using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Backend.Application.Staff;
using Backend.Domain.Staff;
using Microsoft.EntityFrameworkCore;

namespace Backend.Infrastructure.Persistence.Staff
{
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

        public async Task<StaffMember> FindByIdAsync(string id)
        {
            return await _context.StaffMembers.FindAsync(id);
        }

        public async Task<IEnumerable<StaffMember>> FindAllAsync(StaffMemberFilter filter)
        {
            var query = _context.StaffMembers.AsQueryable();
            if (!string.IsNullOrWhiteSpace(filter.Id))
                query = query.Where(s => s.Id == filter.Id);
            if (!string.IsNullOrWhiteSpace(filter.Name))
                query = query.Where(s => s.ShortName.Contains(filter.Name));
            if (filter.Status.HasValue)
                query = query.Where(s => s.Status == filter.Status.Value);
            // Qualification filter removed
            return await query.ToListAsync();
        }

        public async Task UpdateAsync(StaffMember staffMember)
        {
            _context.StaffMembers.Update(staffMember);
            await _context.SaveChangesAsync();
        }
    }
}
