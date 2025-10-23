namespace Domain.Staff;

public interface IQualificationRepository
{
    Task<Qualification?> GetByIdAsync(QualificationId id);
    Task<Qualification?> GetByCodeAsync(string code);
    Task<List<Qualification>> SearchAsync(string? code, string? name);
    Task<Qualification> AddAsync(Qualification qualification);
    Task UpdateAsync(Qualification qualification);
    Task<bool> CodeExistsAsync(string code);
}