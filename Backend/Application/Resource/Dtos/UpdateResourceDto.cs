namespace Application.Resource.Dtos;

using System.ComponentModel.DataAnnotations;
using Domain.Resource;

public record UpdateResourceDto(
    [Required(ErrorMessage = "Description is required")]
    [MaxLength(500, ErrorMessage = "Description cannot exceed 500 characters")]
    string Description,
    
    [Required(ErrorMessage = "Kind is required")]
    ResourceKind Kind,
    
    [MaxLength(200, ErrorMessage = "Assigned area cannot exceed 200 characters")]
    string? AssignedArea,
    
    [Required(ErrorMessage = "Setup time in minutes is required")]
    [Range(0, 1440, ErrorMessage = "Setup time must be between 0 and 1440 minutes")]
    int SetupTimeMinutes,
    
    List<string>? RequiredQualificationCodes,
    
    // Crane-specific properties
    int? ContainersPerHour,
    
    // Truck-specific properties
    int? ContainersPerTrip,
    int? AverageSpeedKmPerHour,
    
    // Generic capacity description
    string? CapacityDescription
);
