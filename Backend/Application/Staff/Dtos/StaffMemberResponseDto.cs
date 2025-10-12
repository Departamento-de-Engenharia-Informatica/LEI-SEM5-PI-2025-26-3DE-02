using Domain.Staff;

namespace Application.Staff.Dtos;

public record StaffMemberResponseDto(
    string Id,
    string ShortName,
    string Email,
    string Phone,
    IEnumerable<string> Qualifications,
    IEnumerable<DayOfWeek> DaysOfWeek,
    TimeSpan StartHour,
    TimeSpan EndHour,
    StaffStatus Status,
    DateTime CreatedAt,
    DateTime UpdatedAt
);
