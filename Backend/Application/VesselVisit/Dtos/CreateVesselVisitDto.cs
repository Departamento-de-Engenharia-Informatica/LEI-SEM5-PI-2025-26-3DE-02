using System.ComponentModel.DataAnnotations;

namespace Application.VesselVisit.Dtos;

public record CreateVesselVisitDto(
    [Required(ErrorMessage = "Vessel IMO number is required")]
    [RegularExpression(@"^IMO \d{7}$", ErrorMessage = "Vessel IMO must be in format 'IMO XXXXXXX'")]
    string ImoNumber,
    
    [Required(ErrorMessage = "Estimated arrival is required")]
    DateTimeOffset EstimatedArrival,
    
    [Required(ErrorMessage = "Estimated departure is required")]
    DateTimeOffset EstimatedDeparture,
    
    [Required(ErrorMessage = "Shipping agent representative ID is required")]
    int ShippingAgentRepresentativeId,
    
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
