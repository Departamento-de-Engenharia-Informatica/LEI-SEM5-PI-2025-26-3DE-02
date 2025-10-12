using Domain.Staff;
using Application.Staff.Dtos;

namespace Application.Staff.Mappers;

public static class StaffMemberMapper
{
    public static StaffMemberResponseDto ToResponseDto(StaffMember s)
    {
        if (s == null) return null!;
        return new StaffMemberResponseDto(
            s.Id ?? string.Empty,
            s.ShortName ?? string.Empty,
            s.Email?.ToString() ?? string.Empty,
            s.Phone?.ToString() ?? string.Empty,
            s.Qualifications ?? new List<string>(),
            s.OperationalWindow?.DaysOfWeek ?? new List<DayOfWeek>(),
            s.OperationalWindow?.StartHour ?? TimeSpan.Zero,
            s.OperationalWindow?.EndHour ?? TimeSpan.Zero,
            s.Status,
            s.CreatedAt,
            s.UpdatedAt
        );
    }

    public static StaffMember ToDomain(this Application.Staff.Dtos.CreateStaffMemberDto dto)
    {
        return new StaffMember(
            dto.Id,
            dto.ShortName,
            new Domain.Staff.Email(dto.Email),
            new Domain.Staff.Phone(dto.Phone),
            new List<string>(),
            new Domain.Staff.OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour)
        );
    }

    public static void UpdateDomain(this StaffMember s, Application.Staff.Dtos.UpdateStaffMemberDto dto)
    {
        s.Update(
            dto.ShortName,
            new Domain.Staff.Email(dto.Email),
            new Domain.Staff.Phone(dto.Phone),
            new List<string>(),
            new Domain.Staff.OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour)
        );
    }
}
