using System.ComponentModel.DataAnnotations;

namespace Application.VesselVisit.Dtos;

public record CrewMemberDto(
    string Name,
    string CitizenID,
    string Nationality);

public record CreateCrewMemberDto(
    [Required(ErrorMessage = "Crew member name is required")]
    [MaxLength(200, ErrorMessage = "Name cannot exceed 200 characters")]
    string Name,
    
    [Required(ErrorMessage = "Citizen ID is required")]
    [RegularExpression(@"^[a-zA-Z0-9]{1,20}$", ErrorMessage = "Citizen ID must be alphanumeric and max 20 characters")]
    string CitizenID,
    
    [Required(ErrorMessage = "Nationality is required")]
    [MaxLength(100, ErrorMessage = "Nationality cannot exceed 100 characters")]
    string Nationality);

