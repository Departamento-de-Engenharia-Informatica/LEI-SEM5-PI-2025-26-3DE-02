using System.ComponentModel.DataAnnotations;

namespace Application.Dock.Dtos;

public class DockDto
{
    [Required] [MaxLength(100)] public string Name { get; set; }

    [Required] [MaxLength(200)] public string Location { get; set; }

    [Range(1, double.MaxValue, ErrorMessage = "Length must be positive")]
    public double Length { get; set; }

    [Range(1, double.MaxValue, ErrorMessage = "Depth must be positive")]
    public double Depth { get; set; }

    [Range(1, double.MaxValue, ErrorMessage = "MaxDraft must be positive")]
    public double MaxDraft { get; set; }

    public List<int> AllowedVesselTypeIds { get; set; } = new();

    public DockDto(string name, string location, double length, double depth, double maxDraft,
        List<int> allowedVesselTypeIds)
    {
        Name = name;
        Location = location;
        Length = length;
        Depth = depth;
        MaxDraft = maxDraft;
        AllowedVesselTypeIds = allowedVesselTypeIds;
    }
}