using System.ComponentModel.DataAnnotations;

namespace Application.Vessel.Dtos;

public record UpdateVesselTypeDto(
    [Required(ErrorMessage = "Name is required")]
    [MaxLength(100, ErrorMessage = "Name cannot exceed 100 characters")]
    string Name,
    [Required(ErrorMessage = "Description is required")]
    [MaxLength(500, ErrorMessage = "Description cannot exceed 500 characters")]
    string Description,
    [Range(1, int.MaxValue, ErrorMessage = "Capacity must be a positive number")]
    int Capacity,
    [Range(1, int.MaxValue, ErrorMessage = "Max number of rows must be a positive number")]
    int MaxNumberOfRows,
    [Range(1, int.MaxValue, ErrorMessage = "Max number of bays must be a positive number")]
    int MaxNumberOfBays,
    [Range(1, int.MaxValue, ErrorMessage = "Max number of tiers must be a positive number")]
    int MaxNumberOfTiers,
    [Range(1, int.MaxValue, ErrorMessage = "Length must be a positive number")]
    double Length,
    [Range(1, int.MaxValue, ErrorMessage = "Beam must be a positive number")]
    double Beam,
    [Range(1, int.MaxValue, ErrorMessage = "Draft must be a positive number")]
    double Draft);