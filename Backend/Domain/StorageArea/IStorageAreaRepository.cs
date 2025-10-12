namespace Domain.StorageArea;

public interface IStorageAreaRepository
{
    Task<List<StorageArea>> GetAllStorageAreas();
    Task<StorageArea?> GetStorageAreaById(Guid id);
    Task<List<StorageArea>> SearchStorageAreas(string? location, StorageAreaType? type);
    Task RegisterStorageArea(StorageArea storageArea);
    Task SaveChangesAsync();
    Task<bool> DockExists(int dockId);
    Task<List<int>> ValidateDockIds(List<int> dockIds);
}
