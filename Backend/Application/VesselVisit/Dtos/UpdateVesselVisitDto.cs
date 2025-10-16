using System.ComponentModel.DataAnnotations;

namespace Application.VesselVisit.Dtos;

public record UpdateVesselVisitDto(
    [Required(ErrorMessage = "Estimated arrival is required")]
    DateTimeOffset EstimatedArrival,
    
    [Required(ErrorMessage = "Estimated departure is required")]
    DateTimeOffset EstimatedDeparture)
{
    public void Validate()
    {
        if (EstimatedDeparture <= EstimatedArrival)
        {
            throw new ArgumentException("Estimated departure must be after estimated arrival.");
        }
    }
}
