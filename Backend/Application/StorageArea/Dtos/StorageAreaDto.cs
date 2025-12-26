using Domain.StorageArea;

namespace Application.StorageArea.Dtos;

public class StorageAreaDto
{
    public Guid Id { get; set; }
    public StorageAreaType Type { get; set; }
    public string Location { get; set; } = string.Empty;
    public int MaxCapacityTEU { get; set; }
    public int CurrentOccupancyTEU { get; set; }
    public bool ServesAllDocks { get; set; }
    public List<int> AssociatedDocks { get; set; } = new();
    public Dictionary<int, double> DistanceToDock { get; set; } = new();
    public double X { get; set; }
    public double Y { get; set; }
    public double Z { get; set; }
    public double Rotation { get; set; }
}
