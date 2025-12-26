using System.ComponentModel.DataAnnotations;

namespace Application.Dock.Dtos;

public class CreateDockDto
{
    [Required] [MaxLength(100)] public required string Name { get; set; }

    [Required] [MaxLength(100)] public required string Terminal { get; set; }

    [Required] [MaxLength(100)] public required string Berth { get; set; }

    [Range(1, double.MaxValue)] public double Length { get; set; }

    [Range(1, double.MaxValue)] public double Depth { get; set; }

    [Range(1, double.MaxValue)] public double MaxDraft { get; set; }

    [Range(1, int.MaxValue)] public int NumberOfSTSCranes { get; set; }

    public double X { get; set; }

    public double Y { get; set; }

    public double Z { get; set; }
    
    public double Rotation { get; set; }

    public List<int> AllowedVesselTypeIds { get; set; } = new();
}