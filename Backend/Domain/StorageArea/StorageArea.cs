using Domain.Common;
using Domain.Shared;
using System.Text.Json.Serialization;

namespace Domain.StorageArea;

/// <summary>
/// Representa uma área de armazenamento (pátio ou armazém) com capacidade, localização e relação com cais.
/// </summary>
public class StorageArea : Entity<StorageAreaId>
{
    public StorageAreaType Type { get; private set; }
    public string Location { get; private set; } = string.Empty;
    public int MaxCapacityTEU { get; private set; }
    public int CurrentOccupancyTEU { get; private set; }
    public bool ServesAllDocks { get; private set; }
    public List<int> AssociatedDocks { get; private set; } = new();
    public Dictionary<int, double> DistanceToDock { get; private set; } = new();
    public double X { get; private set; }
    public double Y { get; private set; }
    public double Z { get; private set; }
    public double Rotation { get; private set; }

    private StorageArea() { }

    /// <summary>
    /// Construtor com id tipado e parâmetros completos (usado por serialização/EF).
    /// </summary>
    [JsonConstructor]
    public StorageArea(
        StorageAreaId id,
        StorageAreaType type,
        string location,
        int maxCapacityTEU,
        int currentOccupancyTEU,
        bool servesAllDocks,
        List<int>? associatedDocks = null,
        Dictionary<int, double>? distanceToDock = null,
        double x = 0,
        double y = 0,
        double z = 0,
        double rotation = 0)
    {
        if (id is null) throw new ArgumentNullException(nameof(id));
        Id = id;
        Update(type, location, maxCapacityTEU, currentOccupancyTEU, servesAllDocks, associatedDocks, distanceToDock, x, y, z, rotation);
    }

    /// <summary>
    /// Construtor de conveniência que gera um novo identificador para a StorageArea.
    /// </summary>
    public StorageArea(
        StorageAreaType type,
        string location,
        int maxCapacityTEU,
        int currentOccupancyTEU,
        bool servesAllDocks,
        List<int>? associatedDocks = null,
        Dictionary<int, double>? distanceToDock = null,
        double x = 0,
        double y = 0,
        double z = 0,
        double rotation = 0)
        : this(StorageAreaId.NewId(), type, location, maxCapacityTEU, currentOccupancyTEU, servesAllDocks, associatedDocks, distanceToDock, x, y, z, rotation)
    {
    }

    /// <summary>
    /// Actualiza os campos da StorageArea e valida os parâmetros fornecidos.
    /// </summary>
    public void Update(
        StorageAreaType type,
        string location,
        int maxCapacityTEU,
        int currentOccupancyTEU,
        bool servesAllDocks,
        List<int>? associatedDocks = null,
        Dictionary<int, double>? distanceToDock = null,
        double x = 0,
        double y = 0,
        double z = 0,
        double rotation = 0)
    {
        ValidateStorageArea(location, maxCapacityTEU, currentOccupancyTEU, servesAllDocks, associatedDocks);

        Type = type;
        Location = location;
        MaxCapacityTEU = maxCapacityTEU;
        CurrentOccupancyTEU = currentOccupancyTEU;
        ServesAllDocks = servesAllDocks;
        AssociatedDocks = associatedDocks ?? new List<int>();
        DistanceToDock = distanceToDock ?? new Dictionary<int, double>();
        X = x;
        Y = y;
        Z = z;
        Rotation = rotation;
    }

    /// <summary>
    /// Actualiza a ocupação corrente (TEU). Lança BadRequestHttpException para valores inválidos.
    /// </summary>
    public void UpdateOccupancy(int newOccupancy)
    {
        if (newOccupancy < 0)
            throw new BadRequestHttpException("Current occupancy cannot be negative");

        if (newOccupancy > MaxCapacityTEU)
            throw new BadRequestHttpException(
                $"Current occupancy ({newOccupancy} TEU) cannot exceed maximum capacity ({MaxCapacityTEU} TEU)");

        CurrentOccupancyTEU = newOccupancy;
    }

    /// <summary>
    /// Valida os parâmetros da StorageArea e lança BadRequestHttpException em caso de dados inválidos.
    /// </summary>
    private void ValidateStorageArea(
        string location,
        int maxCapacityTEU,
        int currentOccupancyTEU,
        bool servesAllDocks,
        List<int>? associatedDocks)
    {
        if (string.IsNullOrWhiteSpace(location))
            throw new BadRequestHttpException("Location is required");

        if (maxCapacityTEU <= 0)
            throw new BadRequestHttpException("Maximum capacity must be greater than zero");

        if (currentOccupancyTEU < 0)
            throw new BadRequestHttpException("Current occupancy cannot be negative");

        if (currentOccupancyTEU > maxCapacityTEU)
            throw new BadRequestHttpException(
                $"Current occupancy ({currentOccupancyTEU} TEU) cannot exceed maximum capacity ({maxCapacityTEU} TEU)");

        if (!servesAllDocks && (associatedDocks == null || !associatedDocks.Any()))
            throw new BadRequestHttpException(
                "When servesAllDocks is false, at least one associated dock must be provided");
    }
}
