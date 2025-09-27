using System.ComponentModel.DataAnnotations;

namespace Backend.Application.Contracts.DTO;

public class CreatingVesselTypeDTO
{
    [Required(ErrorMessage = "Name is required")]
    [MaxLength(100, ErrorMessage = "Name cannot exceed 100 characters")]
    public required string Name { get; set; }
    [Required(ErrorMessage = "Description is required")]
    [MaxLength(500, ErrorMessage = "Description cannot exceed 500 characters")]
    public required string Description { get; set; }
    [Range(1, int.MaxValue, ErrorMessage = "Capacity must be a positive number")]
    public int Capacity { get; set; }
    [Range(1, int.MaxValue, ErrorMessage = "Max number of rows must be a positive number")]
    public int MaxNumberOfRows { get; set; }
    [Range(1, int.MaxValue, ErrorMessage = "Max number of bays must be a positive number")]
    public int MaxNumberOfBays { get; set; }
    [Range(1, int.MaxValue, ErrorMessage = "Max number of tiers must be a positive number")]
    public int MaxNumberOfTiers { get; set; }
}