using System.ComponentModel.DataAnnotations;

namespace Application.Dock.Dtos;

public record UpdateDockDto(
    [Required(ErrorMessage = "Name is required")]
    [MaxLength(100, ErrorMessage = "Name cannot exceed 100 characters")]
    string Name,
    [Required(ErrorMessage = "Terminal is required")]
    [MaxLength(100, ErrorMessage = "Terminal cannot exceed 100 characters")]
    string Terminal,
    [Required(ErrorMessage = "Berth is required")]
    [MaxLength(100, ErrorMessage = "Berth cannot exceed 100 characters")]
    string Berth,
    [Range(1, double.MaxValue, ErrorMessage = "Length must be a positive number")]
    double Length,
    [Range(1, double.MaxValue, ErrorMessage = "Depth must be a positive number")]
    double Depth,
    [Range(1, double.MaxValue, ErrorMessage = "Max draft must be a positive number")]
    double MaxDraft,
    [Range(1, int.MaxValue, ErrorMessage = "Number of STS cranes must be a positive number")]
    int NumberOfSTSCranes,
    double X,
    double Y,
    double Z,
    double Rotation,
    List<int>? AllowedVesselTypeIds);
