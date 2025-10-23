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

    // Qualification codes
    List<string> Qualifications,

    // Operational window fields
    [Required]
    List<DayOfWeek> DaysOfWeek,
    [Required]
    TimeSpan StartHour,
    [Required]
    TimeSpan EndHour
);

public record CreateStaffMemberDtoWithQualifications(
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

    [Required]
    List<string> Qualifications,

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

    List<string> Qualifications,
    [Required]
    List<DayOfWeek> DaysOfWeek,
    [Required]
    TimeSpan StartHour,
    [Required]
    TimeSpan EndHour
);
