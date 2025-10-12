using Domain.Staff;
using Application.Staff.Mappers;

namespace Application.Staff;

public class StaffMemberService
{
    private readonly IStaffMemberRepository _repository;

    public StaffMemberService(IStaffMemberRepository repository)
    {
        _repository = repository;
    }

    public async Task<StaffMember> RegisterStaffMemberAsync(
        string id, 
        string shortName, 
        Email email, 
        Phone phone,
        List<string> qualifications,
        OperationalWindow operationalWindow)
    {
        // Prevent duplicate IDs
        var existing = await _repository.FindByIdAsync(id);
        if (existing != null)
            throw new Exception("Duplicate mecanographic number");

        var staff = new StaffMember(id, shortName, email, phone, qualifications, operationalWindow);
        await _repository.SaveAsync(staff);
        return staff;
    }

    public async Task<StaffMember> UpdateStaffMemberAsync(string id, string shortName, Email email, Phone phone,
        List<string> qualifications, OperationalWindow operationalWindow)
    {
        var staff = await _repository.FindByIdAsync(id);
        if (staff == null)
            throw new Exception("Staff member not found");

        staff.Update(shortName, email, phone, qualifications, operationalWindow);
        await _repository.UpdateAsync(staff);
        return staff;
    }

    public async Task DeactivateStaffMemberAsync(string id)
    {
        var staff = await _repository.FindByIdAsync(id);
        if (staff == null)
            throw new Exception("Staff member not found");
        staff.Deactivate();
        await _repository.UpdateAsync(staff);
    }

    public async Task ReactivateStaffMemberAsync(string id)
    {
        var staff = await _repository.FindByIdAsync(id);
        if (staff == null)
            throw new Exception("Staff member not found");
        staff.Reactivate();
        await _repository.UpdateAsync(staff);
    }

    public async Task<StaffMember?> GetStaffMemberByIdAsync(string id)
    {
        return await _repository.FindByIdAsync(id);
    }

    public async Task<IEnumerable<StaffMember>> SearchStaffMembersAsync(StaffMemberFilter filter)
    {
        return await _repository.FindAllAsync(filter);
    }

    // Convenience overloads that accept DTOs (keeps controller thin)
    public async Task<StaffMember> RegisterStaffMemberAsync(Application.Staff.Dtos.CreateStaffMemberDto dto)
    {
        // Prevent duplicate IDs
        var existing = await _repository.FindByIdAsync(dto.Id);
        if (existing != null)
            throw new Exception("Duplicate mecanographic number");

        var staff = dto.ToDomain();
        await _repository.SaveAsync(staff);
        return staff;
    }

    public async Task<StaffMember> UpdateStaffMemberAsync(string id, Application.Staff.Dtos.UpdateStaffMemberDto dto)
    {
        var staff = await _repository.FindByIdAsync(id);
        if (staff == null)
            throw new Exception("Staff member not found");

        staff.UpdateDomain(dto);
        await _repository.UpdateAsync(staff);
        return staff;
    }
}