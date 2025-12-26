using System.ComponentModel.DataAnnotations;

namespace Application.Dock.Dtos;

public class DockDto
{
    public int Id { get; set; }

    [Required] [MaxLength(100)] public string Name { get; set; }

    [Required] [MaxLength(100)] public string Terminal { get; set; }

    [Required] [MaxLength(100)] public string Berth { get; set; }

    [Range(1, double.MaxValue, ErrorMessage = "Length must be positive")]
    public double Length { get; set; }

    [Range(1, double.MaxValue, ErrorMessage = "Depth must be positive")]
    public double Depth { get; set; }

    [Range(1, double.MaxValue, ErrorMessage = "MaxDraft must be positive")]
    public double MaxDraft { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "NumberOfSTSCranes must be positive")]
    public int NumberOfSTSCranes { get; set; }

    public double X { get; set; }

    public double Y { get; set; }

    public double Z { get; set; }
    
    public double Rotation { get; set; }

    public List<int> AllowedVesselTypeIds { get; set; } = new();

    public DockDto(int id, string name, string terminal, string berth, double length, double depth, double maxDraft,
        int numberOfSTSCranes, double x, double y, double z, double rotation, List<int> allowedVesselTypeIds)
    {
        Id = id;
        Name = name;
        Terminal = terminal;
        Berth = berth;
        Length = length;
        Depth = depth;
        MaxDraft = maxDraft;
        NumberOfSTSCranes = numberOfSTSCranes;
        X = x;
        Y = y;
        Z = z;
        Rotation = rotation;
        AllowedVesselTypeIds = allowedVesselTypeIds;
    }
}