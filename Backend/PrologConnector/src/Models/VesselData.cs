using System.ComponentModel.DataAnnotations;

namespace PrologConnector.Models;

public class VesselData
{
    [Required]
    [MinLength(1)]
    public string Id { get; set; } = string.Empty;

    [Required]
    [Range(0, int.MaxValue)]
    public int ArrivalTime { get; set; }

    [Required]
    [Range(0, int.MaxValue)]
    public int DesiredDepartureTime { get; set; }

    [Required]
    [Range(1, int.MaxValue)]
    public int UnloadTime { get; set; }

    [Required]
    [Range(1, int.MaxValue)]
    public int LoadTime { get; set; }
}
