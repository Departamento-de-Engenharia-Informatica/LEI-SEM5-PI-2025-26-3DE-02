using System.ComponentModel.DataAnnotations;

namespace Application.Dock.Dtos;

public class CreateDockDto
{
    [Required] [MaxLength(100)] public required string Name { get; set; }

    [Required] [MaxLength(200)] public required string Location { get; set; }

    [Range(1, double.MaxValue)] public double Length { get; set; }

    [Range(1, double.MaxValue)] public double Depth { get; set; }

    [Range(1, double.MaxValue)] public double MaxDraft { get; set; }

    public List<int> AllowedVesselTypeIds { get; set; } = new();
}