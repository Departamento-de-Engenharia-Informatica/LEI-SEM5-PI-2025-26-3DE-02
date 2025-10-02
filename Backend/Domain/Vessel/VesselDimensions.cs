namespace Domain.Vessel;
using System.ComponentModel.DataAnnotations;

public record VesselDimensions(
    [Range(1, int.MaxValue, ErrorMessage = "Max number of rows must be a positive number")]
    int MaxNumberOfRows,
    [Range(1, int.MaxValue, ErrorMessage = "Max number of bays must be a positive number")]
    int MaxNumberOfBays,
    [Range(1, int.MaxValue, ErrorMessage = "Max number of tiers must be a positive number")]
    int MaxNumberOfTiers);