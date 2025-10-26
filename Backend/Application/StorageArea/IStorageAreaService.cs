using Application.StorageArea.Dtos;
using Domain.StorageArea;

namespace Application.StorageArea;

/// <summary>
/// Interface do serviço de aplicação para StorageArea.
/// Define operações públicas expostas à camada de apresentação (controllers).
/// </summary>
public interface IStorageAreaService
{
    /// <summary>Obtém todas as StorageAreas.</summary>
    Task<List<Domain.StorageArea.StorageArea>> GetAllStorageAreas();

    /// <summary>Obtém uma StorageArea por Id.</summary>
    Task<Domain.StorageArea.StorageArea> GetStorageAreaById(Guid id);

    /// <summary>Procura StorageAreas por localização e tipo.</summary>
    Task<List<Domain.StorageArea.StorageArea>> SearchStorageAreas(string? location, StorageAreaType? type);

    /// <summary>Regista uma nova StorageArea a partir de um DTO.</summary>
    Task<Domain.StorageArea.StorageArea> RegisterStorageArea(CreateStorageAreaDto dto);

    /// <summary>Actualiza uma StorageArea existente identificada por id.</summary>
    Task UpdateStorageArea(Guid id, UpdateStorageAreaDto dto);
}
