
using Application.Staff.Dtos;
using Domain.Staff;

namespace Application.Staff;

public class QualificationService
{
    private readonly IQualificationRepository _repo;
    
    public QualificationService(IQualificationRepository repo)
    {
        _repo = repo;
    }

    public async Task<Qualification> CreateQualificationAsync(CreateQualificationDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Code) || string.IsNullOrWhiteSpace(dto.Name))
            throw new ArgumentException("Code and Name are required.");
        if (await _repo.CodeExistsAsync(dto.Code))
            throw new QualificationAlreadyExistsException(dto.Code);
        var qualification = new Qualification(dto.Code, dto.Name);
        await _repo.AddAsync(qualification);
        return qualification;
    }

    public async Task<Qualification> UpdateQualificationAsync(UpdateQualificationDto dto)
    {
        var qualification = await _repo.GetByIdAsync(dto.Id);
        if (qualification == null)
            throw new QualificationNotFoundException(dto.Id);
        if (string.IsNullOrWhiteSpace(dto.Code) || string.IsNullOrWhiteSpace(dto.Name))
            throw new ArgumentException("Code and Name are required.");
        if (qualification.Code != dto.Code && await _repo.CodeExistsAsync(dto.Code))
            throw new QualificationAlreadyExistsException(dto.Code);
        qualification.Update(dto.Code, dto.Name);
        await _repo.UpdateAsync(qualification);
        return qualification;
    }

    public async Task<List<Qualification>> SearchQualificationsAsync(string? code, string? name)
    {
        return await _repo.SearchAsync(code, name);
    }

    public async Task ValidateQualificationCodesExistAsync(IEnumerable<string> codes)
    {
        if (codes == null) return;
        foreach (var code in codes)
        {
            if (string.IsNullOrWhiteSpace(code))
                throw new ArgumentException("Qualification code cannot be empty");
            var exists = await _repo.CodeExistsAsync(code);
            if (!exists)
                throw new ArgumentException($"Qualification code not found: {code}");
        }
    }
}