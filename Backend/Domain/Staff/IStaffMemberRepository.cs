namespace Domain.Staff;

/// <summary>
/// Repositório de armazenamento e consulta de StaffMember no domínio.
/// Implementações persistirão/recuperarão entidades de membros do staff.
/// </summary>
public interface IStaffMemberRepository
{
    /// <summary>
    /// Persiste um novo StaffMember no repositório.
    /// </summary>
    Task SaveAsync(StaffMember staffMember);

    /// <summary>
    /// Recupera um StaffMember pelo id tipado, ou null se não existir.
    /// </summary>
    Task<StaffMember?> FindByIdAsync(StaffMemberId id);

    /// <summary>
    /// Pesquisa membros do staff com base em filtros (id, nome, estado).
    /// </summary>
    Task<IEnumerable<StaffMember>> FindAllAsync(StaffMemberFilter filter);

    /// <summary>
    /// Actualiza um StaffMember existente no repositório.
    /// </summary>
    Task UpdateAsync(StaffMember staffMember);

    /// <summary>
    /// Recupera um StaffMember pelo email, ou null se não existir.
    /// </summary>
    Task<StaffMember?> FindByEmailAsync(Domain.Shared.Email email);

    /// <summary>
    /// Verifica se existe um StaffMember com o email especificado, excluindo opcionalmente um ID.
    /// </summary>
    Task<bool> ExistsByEmailAsync(Domain.Shared.Email email, StaffMemberId? excludeId = null);

    /// <summary>
    /// Verifica se existe um StaffMember com o telefone especificado, excluindo opcionalmente um ID.
    /// </summary>
    Task<bool> ExistsByPhoneAsync(Domain.Shared.Phone phone, StaffMemberId? excludeId = null);
}

/// <summary>
/// Filtro de pesquisa para membros do staff usado nas consultas do repositório.
/// </summary>
public class StaffMemberFilter
{
    public StaffMemberId? Id { get; set; }
    public string? Name { get; set; }
    public StaffStatus? Status { get; set; }
    // Qualification property removed
}
