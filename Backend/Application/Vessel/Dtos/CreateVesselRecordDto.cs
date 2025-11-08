namespace Application.Vessel.Dtos;

using System.ComponentModel.DataAnnotations;
using Domain.Vessel;
public record CreateVesselRecordDto(
    [Required(ErrorMessage = "IMO Number is required")]
    [Range(100000, 999999, ErrorMessage = "IMO Number must have exactly 6 digits")]
    int ImoNumber,
    [Required(ErrorMessage = "Name is required")]
    [MaxLength(100, ErrorMessage = "Name cannot exceed 100 characters")]
    string Name,
    [Required(ErrorMessage = "Vessel Type is required")]
    int VesselTypeId,
    [Required(ErrorMessage = "Vessel Owner is required")]
    string VesselOwner,
    [Required(ErrorMessage = "Vessel Operator is required")]
    string VesselOperator,
    [Range(1, int.MaxValue, ErrorMessage = "Length must be a positive number")]
    double Length,
    [Range(1, int.MaxValue, ErrorMessage = "Beam must be a positive number")]
    double Beam,
    [Range(1, int.MaxValue, ErrorMessage = "Draft must be a positive number")]
    double Draft);