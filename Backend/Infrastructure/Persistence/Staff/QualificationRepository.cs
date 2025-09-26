using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Backend.Domain.Staff;
using Microsoft.EntityFrameworkCore;

namespace Backend.Infrastructure.Persistence.Staff
{
    public class QualificationRepository : IQualificationRepository
    {
        private readonly ApplicationDbContext _context;
        public QualificationRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<Qualification?> GetByIdAsync(Guid id)
        {
            return await _context.Qualifications.FindAsync(id);
        }

        public async Task<Qualification?> GetByCodeAsync(string code)
        {
            return await _context.Qualifications.FirstOrDefaultAsync(q => q.Code == code);
        }

        public async Task<List<Qualification>> SearchAsync(string? code, string? name)
        {
            var query = _context.Qualifications.AsQueryable();
            if (!string.IsNullOrWhiteSpace(code))
                query = query.Where(q => q.Code.Contains(code));
            if (!string.IsNullOrWhiteSpace(name))
                query = query.Where(q => q.Name.Contains(name));
            return await query.ToListAsync();
        }

        public async Task AddAsync(Qualification qualification)
        {
            _context.Qualifications.Add(qualification);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateAsync(Qualification qualification)
        {
            _context.Qualifications.Update(qualification);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> CodeExistsAsync(string code)
        {
            return await _context.Qualifications.AnyAsync(q => q.Code == code);
        }
    }
}
