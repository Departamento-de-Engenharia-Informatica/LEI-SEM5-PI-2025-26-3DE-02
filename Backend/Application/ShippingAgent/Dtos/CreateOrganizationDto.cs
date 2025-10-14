namespace Application.ShippingAgent.Dtos;

using System.ComponentModel.DataAnnotations;

public record CreateOrganizationDto(
    string Id,
    [Required(ErrorMessage = "Legal Name is required")]
    [MaxLength(100, ErrorMessage = "Legal Name cannot exceed 100 characters")]
    string LegalName,
    [Required(ErrorMessage = "Alternative Name is required")]
    [MaxLength(100, ErrorMessage = "Alternative Name cannot exceed 100 characters")]
    string AlternativeName,
    [Required(ErrorMessage = "Tax Number Name is required")]
    string TaxNumber,
    string City,
    string Street,
    string Country,
    int RepresentativeId);