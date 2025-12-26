namespace Domain.Dock;
using System.ComponentModel.DataAnnotations;

public record DockLocation(
    [Required(ErrorMessage = "Terminal is required")]
    [MaxLength(100, ErrorMessage = "Terminal cannot exceed 100 characters")]
    string Terminal,
    [Required(ErrorMessage = "Berth is required")]
    [MaxLength(100, ErrorMessage = "Berth cannot exceed 100 characters")]
    string Berth,
    [Required(ErrorMessage = "X coordinate is required")]
    double X,
    [Required(ErrorMessage = "Y coordinate is required")]
    double Y,
    [Required(ErrorMessage = "Z coordinate is required")]
    double Z,
    double Rotation = 0);
