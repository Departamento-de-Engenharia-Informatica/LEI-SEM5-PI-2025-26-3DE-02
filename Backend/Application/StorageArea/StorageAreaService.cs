using Application.StorageArea.Dtos;
using Domain.Common;
using Domain.StorageArea;
using StorageAreaEntity = Domain.StorageArea.StorageArea;

namespace Application.StorageArea;

public class StorageAreaService(IStorageAreaRepository repository) : IStorageAreaService
{
    public async Task<List<StorageAreaEntity>> GetAllStorageAreas()
    {
        return await repository.GetAllStorageAreas();
    }

    public async Task<StorageAreaEntity> GetStorageAreaById(Guid id)
    {
        var storageArea = await repository.GetStorageAreaById(id);
        return storageArea ?? throw new NotFoundHttpException($"Storage area with ID {id} not found");
    }

    public async Task<List<StorageAreaEntity>> SearchStorageAreas(string? location, StorageAreaType? type)
    {
        return await repository.SearchStorageAreas(location, type);
    }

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
            dto.DistanceToDock
        );

        await repository.RegisterStorageArea(storageArea);
        await repository.SaveChangesAsync();

        return storageArea;
    }

    public async Task UpdateStorageArea(Guid id, UpdateStorageAreaDto dto)
    {
        var storageArea = await repository.GetStorageAreaById(id);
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
            dto.DistanceToDock
        );

        await repository.SaveChangesAsync();
    }

    private async Task<List<int>> ValidateAssociatedDocks(List<int> dockIds)
    {
        return await repository.ValidateDockIds(dockIds);
    }
}
