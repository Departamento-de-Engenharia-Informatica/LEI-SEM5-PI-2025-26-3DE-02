using System.ComponentModel.DataAnnotations;
using Domain.VesselVisit;

namespace Application.VesselVisit.Dtos;

public record ContainerDto(
    string ContainerID,
    string CargoDescription,
    CargoType CargoType,
    int Bay,
    int Row,
    int Tier);

public record CreateContainerDto(
    [Required(ErrorMessage = "Container ID is required")]
    [RegularExpression(@"^[A-Z]{3}U\d{6}\d$", ErrorMessage = "Container ID must comply with ISO 6346 format (e.g., MSKU3881445)")]
    string ContainerID,
    
    [Required(ErrorMessage = "Cargo description is required")]
    [MaxLength(500, ErrorMessage = "Cargo description cannot exceed 500 characters")]
    string CargoDescription,
    
    [Required(ErrorMessage = "Cargo type is required")]
    CargoType CargoType,
    
    [Required(ErrorMessage = "Bay is required")]
    [Range(1, int.MaxValue, ErrorMessage = "Bay must be a positive number")]
    int Bay,
    
    [Required(ErrorMessage = "Row is required")]
    [Range(1, int.MaxValue, ErrorMessage = "Row must be a positive number")]
    int Row,
    
    [Required(ErrorMessage = "Tier is required")]
    [Range(1, int.MaxValue, ErrorMessage = "Tier must be a positive number")]
    int Tier);