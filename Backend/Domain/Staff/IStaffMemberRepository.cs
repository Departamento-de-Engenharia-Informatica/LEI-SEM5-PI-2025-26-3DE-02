namespace Domain.Staff;

public interface IStaffMemberRepository
{
    Task SaveAsync(StaffMember staffMember);
    Task<StaffMember?> FindByIdAsync(StaffMemberId id);
    Task<IEnumerable<StaffMember>> FindAllAsync(StaffMemberFilter filter);
    Task UpdateAsync(StaffMember staffMember);
}

public class StaffMemberFilter
{
    public StaffMemberId? Id { get; set; }
    public string? Name { get; set; }
    public StaffStatus? Status { get; set; }
    // Qualification property removed
}
