namespace Domain.StorageArea;


/// <summary>
/// Repositório do domínio para StorageArea (persistência e consultas).
/// </summary>
public interface IStorageAreaRepository
{
    /// <summary>Obtém todas as StorageAreas disponíveis.</summary>
    Task<List<StorageArea>> GetAllStorageAreas();
    
    /// <summary>Obtém uma StorageArea pelo seu id tipado.</summary>
    Task<StorageArea?> GetByIdAsync(StorageAreaId id);
    
    /// <summary>Procura StorageAreas por localização e tipo.</summary>
    Task<List<StorageArea>> SearchStorageAreas(string? location, StorageAreaType? type);
    
    /// <summary>Adiciona uma nova StorageArea ao repositório.</summary>
    Task<StorageArea> AddAsync(StorageArea storageArea);
    
    /// <summary>Verifica se um dock existe.</summary>
    Task<bool> DockExists(int dockId);
    
    /// <summary>Valida os IDs dos docks fornecidos.</summary>
    Task<List<int>> ValidateDockIds(List<int> dockIds);
}
