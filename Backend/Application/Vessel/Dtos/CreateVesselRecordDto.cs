namespace Application.Vessel.Dtos;

using System.ComponentModel.DataAnnotations;
using Domain.Vessel;
public record CreateVesselRecordDto(
    [Required(ErrorMessage = "IMO Number is required")]
    int ImoNumber,
    [Required(ErrorMessage = "Name is required")]
    [MaxLength(100, ErrorMessage = "Name cannot exceed 100 characters")]
    string Name,
    [Required(ErrorMessage = "Vessel Type is required")]
    int VesselTypeId,
    [Required(ErrorMessage = "Vessel Owner is required")]
    [MaxLength(100, ErrorMessage = "Vessel Owner cannot exceed 100 characters")]
    string Owner);