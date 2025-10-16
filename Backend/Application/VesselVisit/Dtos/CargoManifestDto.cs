using System.ComponentModel.DataAnnotations;
using Domain.VesselVisit;

namespace Application.VesselVisit.Dtos;

public record CargoManifestDto(
    int Id,
    ManifestType ManifestType,
    List<ContainerDto> Containers);

public record CreateCargoManifestDto(
    [Required(ErrorMessage = "Manifest type is required")]
    ManifestType ManifestType,
    
    [Required(ErrorMessage = "At least one container is required")]
    [MinLength(1, ErrorMessage = "At least one container is required")]
    List<CreateContainerDto> Containers);

