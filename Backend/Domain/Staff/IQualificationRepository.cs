using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Backend.Domain.Staff
{
    public interface IQualificationRepository
    {
        Task<Qualification?> GetByIdAsync(Guid id);
        Task<Qualification?> GetByCodeAsync(string code);
        Task<List<Qualification>> SearchAsync(string? code, string? name);
        Task AddAsync(Qualification qualification);
        Task UpdateAsync(Qualification qualification);
        Task<bool> CodeExistsAsync(string code);
    }
}
