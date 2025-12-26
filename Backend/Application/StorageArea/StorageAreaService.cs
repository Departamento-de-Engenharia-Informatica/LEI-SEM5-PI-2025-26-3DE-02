using Application.StorageArea.Dtos;
using Domain.Common;
using Domain.StorageArea;
using Domain.Shared;
using StorageAreaEntity = Domain.StorageArea.StorageArea;

namespace Application.StorageArea;

/// <summary>
/// Serviço de aplicação para operações relacionadas com StorageArea (registo, atualização e pesquisa).
/// </summary>
public class StorageAreaService(IStorageAreaRepository repository, IUnitOfWork unitOfWork) : IStorageAreaService
{
    /// <summary>
    /// Obtém todas as StorageAreas.
    /// </summary>
    public async Task<List<StorageAreaEntity>> GetAllStorageAreas()
    {
        return await repository.GetAllStorageAreas();
    }

    /// <summary>
    /// Obtém uma StorageArea por id (lança NotFoundHttpException se não existir).
    /// </summary>
    public async Task<StorageAreaEntity> GetStorageAreaById(Guid id)
    {
        var storageArea = await repository.GetByIdAsync(new StorageAreaId(id));
        return storageArea ?? throw new NotFoundHttpException($"Storage area with ID {id} not found");
    }

    /// <summary>
    /// Procura StorageAreas por localização e tipo.
    /// </summary>
    public async Task<List<StorageAreaEntity>> SearchStorageAreas(string? location, StorageAreaType? type)
    {
        return await repository.SearchStorageAreas(location, type);
    }

    /// <summary>
    /// Regista uma nova StorageArea a partir de um DTO, validando referências a docks.
    /// </summary>
    public async Task<StorageAreaEntity> RegisterStorageArea(CreateStorageAreaDto dto)
    {
        // Validate associated docks if servesAllDocks is false
        if (!dto.ServesAllDocks && dto.AssociatedDocks.Any())
        {
            var invalidDocks = await ValidateAssociatedDocks(dto.AssociatedDocks);
            if (invalidDocks.Any())
            {
                throw new BadRequestHttpException(
                    $"The following dock IDs do not exist: {string.Join(", ", invalidDocks)}");
            }
        }

        // Validate distance to dock references
        if (dto.DistanceToDock.Any())
        {
            var invalidDockIds = await ValidateAssociatedDocks(dto.DistanceToDock.Keys.ToList());
            if (invalidDockIds.Any())
            {
                throw new BadRequestHttpException(
                    $"The following dock IDs in distanceToDock do not exist: {string.Join(", ", invalidDockIds)}");
            }
        }

        var storageArea = new StorageAreaEntity(
            dto.Type,
            dto.Location,
            dto.MaxCapacityTEU,
            dto.CurrentOccupancyTEU,
            dto.ServesAllDocks,
            dto.AssociatedDocks,
            dto.DistanceToDock,
            dto.X,
            dto.Y,
            dto.Z,
            dto.Rotation
        );

        await repository.AddAsync(storageArea);
        await unitOfWork.CommitAsync();

        return storageArea;
    }

    /// <summary>
    /// Actualiza os dados de uma StorageArea existente identificado pelo id.
    /// </summary>
    public async Task UpdateStorageArea(Guid id, UpdateStorageAreaDto dto)
    {
        var storageArea = await repository.GetByIdAsync(new StorageAreaId(id));
        if (storageArea == null)
        {
            throw new NotFoundHttpException($"Storage area with ID {id} not found");
        }

        // Validate associated docks if servesAllDocks is false
        if (!dto.ServesAllDocks && dto.AssociatedDocks.Any())
        {
            var invalidDocks = await ValidateAssociatedDocks(dto.AssociatedDocks);
            if (invalidDocks.Any())
            {
                throw new BadRequestHttpException(
                    $"The following dock IDs do not exist: {string.Join(", ", invalidDocks)}");
            }
        }

        // Validate distance to dock references
        if (dto.DistanceToDock.Any())
        {
            var invalidDockIds = await ValidateAssociatedDocks(dto.DistanceToDock.Keys.ToList());
            if (invalidDockIds.Any())
            {
                throw new BadRequestHttpException(
                    $"The following dock IDs in distanceToDock do not exist: {string.Join(", ", invalidDockIds)}");
            }
        }

        storageArea.Update(
            dto.Type,
            dto.Location,
            dto.MaxCapacityTEU,
            dto.CurrentOccupancyTEU,
            dto.ServesAllDocks,
            dto.AssociatedDocks,
            dto.DistanceToDock,
            dto.X,
            dto.Y,
            dto.Z,
            dto.Rotation
        );

        await unitOfWork.CommitAsync();
    }

    /// <summary>
    /// Valida que os docks associados existem e retorna os ids inválidos se existirem.
    /// </summary>
    private async Task<List<int>> ValidateAssociatedDocks(List<int> dockIds)
    {
        return await repository.ValidateDockIds(dockIds);
    }
}
