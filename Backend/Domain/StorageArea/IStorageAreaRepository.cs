namespace Domain.StorageArea;

public interface IStorageAreaRepository
{
    Task<List<StorageArea>> GetAllStorageAreas();
    Task<StorageArea?> GetByIdAsync(StorageAreaId id);
    Task<List<StorageArea>> SearchStorageAreas(string? location, StorageAreaType? type);
    Task<StorageArea> AddAsync(StorageArea storageArea);
    Task<bool> DockExists(int dockId);
    Task<List<int>> ValidateDockIds(List<int> dockIds);
}
