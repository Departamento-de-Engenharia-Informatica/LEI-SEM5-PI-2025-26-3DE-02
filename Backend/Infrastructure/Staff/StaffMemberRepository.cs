using Domain.Staff;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Staff;

/// <summary>
/// Implementação do repositório para StaffMember baseada em Entity Framework Core.
/// </summary>
public class StaffMemberRepository : BaseRepository<StaffMember, StaffMemberId>, IStaffMemberRepository
{
    public StaffMemberRepository(ApplicationDbContext context)
        : base(context.StaffMembers)
    {
    }

    /// <summary>
    /// Persiste um novo StaffMember no contexto.
    /// </summary>
    public async Task SaveAsync(StaffMember staffMember)
    {
        // AddAsync from BaseRepository returns the entity and is awaited
        await AddAsync(staffMember);
    }

    /// <summary>
    /// Recupera um StaffMember pelo id tipado usando as inclusões configuradas.
    /// </summary>
    public async Task<StaffMember?> FindByIdAsync(Domain.Staff.StaffMemberId id)
    {
        // Use base GetByIdAsync which delegates to the DbSet and ApplyIncludes
        return await GetByIdAsync(id);
    }

    /// <summary>
    /// Pesquisa membros do staff com base no filtro fornecido.
    /// </summary>
    public async Task<IEnumerable<StaffMember>> FindAllAsync(StaffMemberFilter filter)
    {
        var query = Query();
        var id = filter.Id;
        var name = filter.Name;
        var status = filter.Status;

        if (id is not null)
        {
            query = query.Where(s => s.Id == id);
        }
        if (!string.IsNullOrWhiteSpace(name))
            query = query.Where(s => s.ShortName != null && s.ShortName.Contains(name));
        if (status.HasValue)
            query = query.Where(s => s.Status == status.Value);
        // Qualification filter removed
        return await query.ToListAsync();
    }

    /// <summary>
    /// Marca um StaffMember como modificado no contexto (sem commit imediato).
    /// </summary>
    public Task UpdateAsync(StaffMember staffMember)
    {
        DbSet.Update(staffMember);
        return Task.CompletedTask;
    }
}