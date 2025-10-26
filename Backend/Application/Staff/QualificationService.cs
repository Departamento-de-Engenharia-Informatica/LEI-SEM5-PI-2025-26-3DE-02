
using Application.Staff.Dtos;
using Domain.Staff;

namespace Application.Staff;

/// <summary>
/// Serviço de aplicação para gestão de qualificações (criação, atualização e pesquisa).
/// </summary>
public class QualificationService
{
    private readonly IQualificationRepository _repo;
    private readonly Domain.Shared.IUnitOfWork _unitOfWork;
    
    /// <summary>
    /// Cria o serviço com o repositório de qualificações e unidade de trabalho.
    /// </summary>
    public QualificationService(IQualificationRepository repo, Domain.Shared.IUnitOfWork unitOfWork)
    {
        _repo = repo;
        _unitOfWork = unitOfWork;
    }

    /// <summary>
    /// Cria uma nova qualificação a partir do DTO e persiste-a.
    /// </summary>
    public virtual async Task<Qualification> CreateQualificationAsync(CreateQualificationDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Code) || string.IsNullOrWhiteSpace(dto.Name))
            throw new ArgumentException("Code and Name are required.");
        if (await _repo.CodeExistsAsync(dto.Code))
            throw new QualificationAlreadyExistsException(dto.Code);
        var qualification = new Qualification(dto.Code, dto.Name);
    await _repo.AddAsync(qualification);
    await _unitOfWork.CommitAsync();
    return qualification;
    }

    /// <summary>
    /// Actualiza uma qualificação existente identificada pelo DTO.
    /// </summary>
    public virtual async Task<Qualification> UpdateQualificationAsync(UpdateQualificationDto dto)
    {
            var qualification = await _repo.GetByIdAsync(new QualificationId(dto.Id));
        if (qualification == null)
                throw new QualificationNotFoundException(new QualificationId(dto.Id));
        if (string.IsNullOrWhiteSpace(dto.Code) || string.IsNullOrWhiteSpace(dto.Name))
            throw new ArgumentException("Code and Name are required.");
        if (qualification.Code != dto.Code && await _repo.CodeExistsAsync(dto.Code))
            throw new QualificationAlreadyExistsException(dto.Code);
    qualification.Update(dto.Code, dto.Name);
    await _repo.UpdateAsync(qualification);
    await _unitOfWork.CommitAsync();
    return qualification;
    }

    /// <summary>
    /// Procura qualificações por código e/ou nome.
    /// </summary>
    public virtual async Task<List<Qualification>> SearchQualificationsAsync(string? code, string? name)
    {
        return await _repo.SearchAsync(code, name);
    }

    /// <summary>
    /// Valida que cada código de qualificação existe; lança ArgumentException se algum não existir.
    /// </summary>
    public virtual async Task ValidateQualificationCodesExistAsync(IEnumerable<string> codes)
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