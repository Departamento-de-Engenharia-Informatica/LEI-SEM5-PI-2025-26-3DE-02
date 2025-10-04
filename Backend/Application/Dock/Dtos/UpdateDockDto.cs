using System.ComponentModel.DataAnnotations;

namespace Application.Dock.Dtos;

public record UpdateDockDto(
    [Required(ErrorMessage = "Name is required")]
    [MaxLength(100, ErrorMessage = "Name cannot exceed 100 characters")]
    string Name,
    [Required(ErrorMessage = "Location is required")]
    [MaxLength(200, ErrorMessage = "Location cannot exceed 200 characters")]
    string Location,
    [Range(1, double.MaxValue, ErrorMessage = "Length must be a positive number")]
    double Length,
    [Range(1, double.MaxValue, ErrorMessage = "Depth must be a positive number")]
    double Depth,
    [Range(1, double.MaxValue, ErrorMessage = "Max draft must be a positive number")]
    double MaxDraft);
