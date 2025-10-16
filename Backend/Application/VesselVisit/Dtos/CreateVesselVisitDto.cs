using System.ComponentModel.DataAnnotations;

namespace Application.VesselVisit.Dtos;

public record CreateVesselVisitDto(
    [Required(ErrorMessage = "Vessel ID is required")]
    [Range(1, int.MaxValue, ErrorMessage = "Vessel ID must be a positive number")]
    int VesselId,
    
    [Required(ErrorMessage = "Estimated arrival is required")]
    DateTimeOffset EstimatedArrival,
    
    [Required(ErrorMessage = "Estimated departure is required")]
    DateTimeOffset EstimatedDeparture,
    
    List<CreateCargoManifestDto>? CargoManifests,
    
    List<CreateCrewMemberDto>? CrewMembers)
{
    public void Validate()
    {
        if (EstimatedDeparture <= EstimatedArrival)
        {
            throw new ArgumentException("Estimated departure must be after estimated arrival.");
        }
    }
}

