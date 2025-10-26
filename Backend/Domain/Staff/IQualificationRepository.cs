namespace Domain.Staff;

/// <summary>
/// Repositório para gerir qualificações no domínio (CRUD e pesquisas).</summary>
public interface IQualificationRepository
{
    /// <summary>Obtém uma qualificação por id tipado.</summary>
    Task<Qualification?> GetByIdAsync(QualificationId id);

    /// <summary>Obtém uma qualificação pelo seu código único.</summary>
    Task<Qualification?> GetByCodeAsync(string code);

    /// <summary>Procura qualificações por código e/ou nome.</summary>
    Task<List<Qualification>> SearchAsync(string? code, string? name);

    /// <summary>Adiciona uma nova qualificação ao repositório.</summary>
    Task<Qualification> AddAsync(Qualification qualification);

    /// <summary>Actualiza uma qualificação existente.</summary>
    Task UpdateAsync(Qualification qualification);

    /// <summary>Verifica se um código de qualificação já existe.</summary>
    Task<bool> CodeExistsAsync(string code);
}