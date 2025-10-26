using System.ComponentModel.DataAnnotations;

namespace Application.Staff.Dtos;

/// <summary>
/// DTO para registo de um StaffMember via API ou camada de apresentação.
/// Contém campos obrigatórios para criação de um membro do staff.
/// </summary>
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

/// <summary>
/// Variante do DTO de criação que exige explicitamente uma lista de qualificações.
/// </summary>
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

/// <summary>
/// DTO usado para atualizar um StaffMember existente (campos obrigatórios para alteração).
/// </summary>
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
