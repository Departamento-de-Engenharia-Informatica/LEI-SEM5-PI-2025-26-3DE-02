using System.Collections.Generic;
using System.Threading.Tasks;
using Backend.Domain.Staff;

namespace Backend.Application.Staff
{
    public interface IStaffMemberService
    {
        Task<StaffMember> RegisterStaffMemberAsync(string id, string shortName, Email email, Phone phone, List<string> qualifications, OperationalWindow operationalWindow);
        Task<StaffMember> UpdateStaffMemberAsync(string id, string shortName, Email email, Phone phone, List<string> qualifications, OperationalWindow operationalWindow);
        Task DeactivateStaffMemberAsync(string id);
        Task ReactivateStaffMemberAsync(string id);
        Task<StaffMember> GetStaffMemberByIdAsync(string id);
        Task<IEnumerable<StaffMember>> SearchStaffMembersAsync(StaffMemberFilter filter);
    }
}
