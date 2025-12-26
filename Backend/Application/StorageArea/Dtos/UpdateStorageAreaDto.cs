using System.ComponentModel.DataAnnotations;
using Domain.StorageArea;

namespace Application.StorageArea.Dtos;

public class UpdateStorageAreaDto
{
    [Required]
    public StorageAreaType Type { get; set; }

    [Required]
    [MaxLength(200)]
    public required string Location { get; set; }

    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "Maximum capacity must be greater than zero")]
    public int MaxCapacityTEU { get; set; }

    [Required]
    [Range(0, int.MaxValue, ErrorMessage = "Current occupancy cannot be negative")]
    public int CurrentOccupancyTEU { get; set; }

    public bool ServesAllDocks { get; set; } = true;

    public List<int> AssociatedDocks { get; set; } = new();

    public Dictionary<int, double> DistanceToDock { get; set; } = new();

    public double X { get; set; }
    public double Y { get; set; }
    public double Z { get; set; }
    public double Rotation { get; set; }
}
