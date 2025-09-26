using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Backend.Domain.Staff;

namespace Backend.Application.Staff
{
    public class QualificationService
    {
        private readonly IQualificationRepository _repo;
        public QualificationService(IQualificationRepository repo)
        {
            _repo = repo;
        }

        public async Task<Qualification> CreateQualificationAsync(CreateQualificationCommand cmd)
        {
            if (string.IsNullOrWhiteSpace(cmd.Code) || string.IsNullOrWhiteSpace(cmd.Name))
                throw new ArgumentException("Code and Name are required.");
            if (await _repo.CodeExistsAsync(cmd.Code))
                throw new QualificationAlreadyExistsException(cmd.Code);
            var qualification = new Qualification
            {
                Id = Guid.NewGuid(),
                Code = cmd.Code,
                Name = cmd.Name,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            await _repo.AddAsync(qualification);
            return qualification;
        }

        public async Task<Qualification> UpdateQualificationAsync(UpdateQualificationCommand cmd)
        {
            var qualification = await _repo.GetByIdAsync(cmd.Id);
            if (qualification == null)
                throw new QualificationNotFoundException(cmd.Id);
            if (string.IsNullOrWhiteSpace(cmd.Code) || string.IsNullOrWhiteSpace(cmd.Name))
                throw new ArgumentException("Code and Name are required.");
            if (qualification.Code != cmd.Code && await _repo.CodeExistsAsync(cmd.Code))
                throw new QualificationAlreadyExistsException(cmd.Code);
            qualification.Code = cmd.Code;
            qualification.Name = cmd.Name;
            qualification.UpdatedAt = DateTime.UtcNow;
            await _repo.UpdateAsync(qualification);
            return qualification;
        }

        public async Task<List<Qualification>> SearchQualificationsAsync(string? code, string? name)
        {
            return await _repo.SearchAsync(code, name);
        }
    }
}
