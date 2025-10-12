namespace Application.Resource.Dtos;

using System.ComponentModel.DataAnnotations;
using Domain.Resource;

public record UpdateResourceStatusDto(
    [Required(ErrorMessage = "Status is required")]
    ResourceStatus Status
);
