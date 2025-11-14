using System.ComponentModel.DataAnnotations;

namespace PrologConnector.Models;

public class ScheduleRequest
{
    [Required]
    [MinLength(1)]
    public List<VesselData> Vessels { get; set; } = new();
}
