using System.ComponentModel.DataAnnotations;

namespace Application.Staff.Dtos;

public record CreateStaffMemberDto(
    [Required]
    string Id,

    [Required]
    [MaxLength(100)]
    string ShortName,

    [Required]
    [EmailAddress]
    string Email,

    [Required]
    [Phone]
    string Phone,

    // Operational window fields
    [Required]
    List<DayOfWeek> DaysOfWeek,
    [Required]
    TimeSpan StartHour,
    [Required]
    TimeSpan EndHour
);

public record UpdateStaffMemberDto(
    [Required]
    [MaxLength(100)]
    string ShortName,

    [Required]
    [EmailAddress]
    string Email,

    [Required]
    [Phone]
    string Phone,

    [Required]
    List<DayOfWeek> DaysOfWeek,
    [Required]
    TimeSpan StartHour,
    [Required]
    TimeSpan EndHour
);
