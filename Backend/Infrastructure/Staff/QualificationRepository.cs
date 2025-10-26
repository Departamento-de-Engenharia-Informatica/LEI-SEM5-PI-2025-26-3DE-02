using Domain.Staff;
using Domain.Shared;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Staff;

/// <summary>
/// Repositório de qualificações (Qualification) suportado por Entity Framework Core.
/// Implementa operações de consulta e persistência sobre a entidade <see cref="Qualification"/>.
/// </summary>
public class QualificationRepository : BaseRepository<Qualification, QualificationId>, IQualificationRepository
{
    private readonly ApplicationDbContext _context;
    public QualificationRepository(ApplicationDbContext context) : base(context.Qualifications)
    {
        _context = context;
    }

    /// <summary>
    /// Obtém uma Qualificação pelo seu código único.
    /// Retorna <c>null</c> se não existir.
    /// </summary>
    /// <param name="code">Código da qualificação.</param>
    /// <returns>A qualificação correspondente ou <c>null</c>.</returns>
    public async Task<Qualification?> GetByCodeAsync(string code)
    {
        return await DbSet.FirstOrDefaultAsync(q => q.Code == code);
    }

    /// <summary>
    /// Pesquisa qualificações aplicando filtros de código e/ou nome.
    /// Ambos os parâmetros são opcionais; quando nulos ou vazios são ignorados.
    /// </summary>
    /// <param name="code">Filtro parcial ou completo para o código.</param>
    /// <param name="name">Filtro parcial ou completo para o nome.</param>
    /// <returns>Lista de qualificações que coincidem com os filtros.</returns>
    public async Task<List<Qualification>> SearchAsync(string? code, string? name)
    {
        var query = DbSet.AsQueryable();
        if (!string.IsNullOrWhiteSpace(code))
            query = query.Where(q => q.Code.Contains(code));
        if (!string.IsNullOrWhiteSpace(name))
            query = query.Where(q => q.Name.Contains(name));
        return await query.ToListAsync();
    }



    /// <summary>
    /// Marca a qualificação como atualizada no contexto. A confirmação (commit)
    /// da alteração é responsabilidade da camada superior (UnitOfWork/Service).
    /// </summary>
    /// <param name="qualification">A entidade Qualification a actualizar.</param>
    public async Task UpdateAsync(Qualification qualification)
    {
        DbSet.Update(qualification);
        // UnitOfWork at service layer owns transactions/commits
    }

    /// <summary>
    /// Verifica se existe uma qualificação com o código fornecido.
    /// </summary>
    /// <param name="code">Código a verificar.</param>
    /// <returns>Verdadeiro se existir ao menos uma qualificação com o código.</returns>
    public async Task<bool> CodeExistsAsync(string code)
    {
        return await DbSet.AnyAsync(q => q.Code == code);
    }
}