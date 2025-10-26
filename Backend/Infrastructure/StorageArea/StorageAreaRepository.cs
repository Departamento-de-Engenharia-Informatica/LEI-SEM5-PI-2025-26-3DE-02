using Domain.StorageArea;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.StorageArea;

/// <summary>
/// Implementação do repositório de StorageArea usando Entity Framework Core.
/// </summary>
public class StorageAreaRepository : BaseRepository<Domain.StorageArea.StorageArea, StorageAreaId>, IStorageAreaRepository
{
    private readonly ApplicationDbContext _context;

    public StorageAreaRepository(ApplicationDbContext context) : base(context.StorageAreas)
    {
        _context = context;
    }

    /// <summary>
    /// Obtém todas as StorageAreas persistidas.
    /// </summary>
    public async Task<List<Domain.StorageArea.StorageArea>> GetAllStorageAreas()
    {
        return await GetAllAsync();
    }

    /// <summary>
    /// Procura StorageAreas por localização (contém) e opcionalmente por tipo.
    /// </summary>
    public async Task<List<Domain.StorageArea.StorageArea>> SearchStorageAreas(string? location, StorageAreaType? type)
    {
        var query = Query();

        if (!string.IsNullOrWhiteSpace(location))
        {
            var searchTerm = location.ToLower();
            query = query.Where(sa => sa.Location.ToLower().Contains(searchTerm));
        }

        if (type.HasValue)
        {
            query = query.Where(sa => sa.Type == type.Value);
        }

        return await query.ToListAsync();
    }

    // Use BaseRepository.AddAsync directly for adding entities

    /// <summary>
    /// Verifica se um dock existe na base de dados.
    /// </summary>
    public async Task<bool> DockExists(int dockId)
    {
        return await _context.Docks.AnyAsync(d => d.Id == dockId);
    }

    /// <summary>
    /// Valida a existência dos docks indicados e devolve a lista de ids inválidos.
    /// </summary>
    public async Task<List<int>> ValidateDockIds(List<int> dockIds)
    {
        var existingDockIds = await _context.Docks
            .Where(d => dockIds.Contains(d.Id))
            .Select(d => d.Id)
            .ToListAsync();

        return dockIds.Except(existingDockIds).ToList();
    }
}
