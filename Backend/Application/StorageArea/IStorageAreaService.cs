using Application.StorageArea.Dtos;
using Domain.StorageArea;

namespace Application.StorageArea;

public interface IStorageAreaService
{
    Task<List<Domain.StorageArea.StorageArea>> GetAllStorageAreas();
    Task<Domain.StorageArea.StorageArea> GetStorageAreaById(Guid id);
    Task<List<Domain.StorageArea.StorageArea>> SearchStorageAreas(string? location, StorageAreaType? type);
    Task<Domain.StorageArea.StorageArea> RegisterStorageArea(CreateStorageAreaDto dto);
    Task UpdateStorageArea(Guid id, UpdateStorageAreaDto dto);
}
