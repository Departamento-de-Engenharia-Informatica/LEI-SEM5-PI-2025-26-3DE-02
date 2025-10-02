using System.ComponentModel.DataAnnotations;

namespace Application.Staff.Dtos;

public record CreateQualificationDto(
    [Required]
    [MaxLength(50)]
    string Code,
    [Required]
    [MaxLength(200)]
    string Name
);

public record UpdateQualificationDto(
    [Required]
    Guid Id,
    [Required]
    [MaxLength(50)]
    string Code,
    [Required]
    [MaxLength(200)]
    string Name
);