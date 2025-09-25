using System.Collections.Generic;
using System.Threading.Tasks;
using Backend.Domain.Staff;

namespace Backend.Application.Staff
{
    public interface IStaffMemberRepository
    {
        Task SaveAsync(StaffMember staffMember);
        Task<StaffMember> FindByIdAsync(string id);
        Task<IEnumerable<StaffMember>> FindAllAsync(StaffMemberFilter filter);
        Task UpdateAsync(StaffMember staffMember);
    }

    public class StaffMemberFilter
    {
    public string? Id { get; set; }
    public string? Name { get; set; }
    public StaffStatus? Status { get; set; }
    // Qualification property removed
    }

    public interface IQualificationService
    {
        Task<bool> QualificationExistsAsync(string qualificationId);
    }
}
