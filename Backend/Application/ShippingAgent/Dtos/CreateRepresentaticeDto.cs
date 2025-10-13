using System.ComponentModel.DataAnnotations;

namespace Application.ShippingAgent.Dtos;

public record CreateRepresentativeDto(    
    [Required(ErrorMessage = "Citizen Id is required")]
    int CitizenId,
    [Required(ErrorMessage = "Name is required")]
    [MaxLength(100, ErrorMessage = "Name cannot exceed 100 characters")]
    string Name,
    [Required(ErrorMessage = "Nationality is required")]
    string Nationality,
    [Required(ErrorMessage = "Email is required")]
    [EmailAddress]
    string Email,
    [Required(ErrorMessage = "Phone is required")]
    [Phone]
    string Phone,
    string ShippingAgentOrganizationId);