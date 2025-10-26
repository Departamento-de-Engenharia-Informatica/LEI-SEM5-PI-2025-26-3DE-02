using Domain.Staff;
using Domain.Shared;

namespace Application.Staff;

/// <summary>
/// Abstraction for StaffMember application service used by controllers and other callers.
/// This interface enables unit-testing controllers by mocking the service.
/// </summary>
public interface IStaffMemberService
{
    Task<StaffMember> RegisterStaffMemberAsync(StaffMemberId id, string shortName, Email email, Phone phone, List<string> qualifications, OperationalWindow operationalWindow);
    Task<StaffMember> RegisterStaffMemberAsync(Application.Staff.Dtos.CreateStaffMemberDto dto);
    Task<StaffMember> UpdateStaffMemberAsync(StaffMemberId id, string shortName, Email email, Phone phone, List<string> qualifications, OperationalWindow operationalWindow);
    Task DeactivateStaffMemberAsync(StaffMemberId id);
    Task ReactivateStaffMemberAsync(StaffMemberId id);
    Task<StaffMember?> GetStaffMemberByIdAsync(StaffMemberId id);
    Task<IEnumerable<StaffMember>> SearchStaffMembersAsync(StaffMemberFilter filter);
}
