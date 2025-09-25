using System.Collections.Generic;
using System.Threading.Tasks;
using Backend.Domain.Staff;

namespace Backend.Application.Staff
{
    public class StaffMemberService : IStaffMemberService
    {
        private readonly IStaffMemberRepository _repository;

        public StaffMemberService(IStaffMemberRepository repository)
        {
            _repository = repository;
        }

        public async Task<StaffMember> RegisterStaffMemberAsync(string id, string shortName, Email email, Phone phone, List<string> qualifications, OperationalWindow operationalWindow)
        {
            // Prevent duplicate IDs
            var existing = await _repository.FindByIdAsync(id);
            if (existing != null)
                throw new System.Exception("Duplicate mecanographic number");

            var staff = new StaffMember(id, shortName, email, phone, qualifications, operationalWindow);
            await _repository.SaveAsync(staff);
            return staff;
        }

        public async Task<StaffMember> UpdateStaffMemberAsync(string id, string shortName, Email email, Phone phone, List<string> qualifications, OperationalWindow operationalWindow)
        {
            var staff = await _repository.FindByIdAsync(id);
            if (staff == null)
                throw new System.Exception("Staff member not found");

            staff.Update(shortName, email, phone, qualifications, operationalWindow);
            await _repository.UpdateAsync(staff);
            return staff;
        }

        public async Task DeactivateStaffMemberAsync(string id)
        {
            var staff = await _repository.FindByIdAsync(id);
            if (staff == null)
                throw new System.Exception("Staff member not found");
            staff.Deactivate();
            await _repository.UpdateAsync(staff);
        }

        public async Task ReactivateStaffMemberAsync(string id)
        {
            var staff = await _repository.FindByIdAsync(id);
            if (staff == null)
                throw new System.Exception("Staff member not found");
            staff.Reactivate();
            await _repository.UpdateAsync(staff);
        }

        public async Task<StaffMember> GetStaffMemberByIdAsync(string id)
        {
            return await _repository.FindByIdAsync(id);
        }

        public async Task<IEnumerable<StaffMember>> SearchStaffMembersAsync(StaffMemberFilter filter)
        {
            return await _repository.FindAllAsync(filter);
        }
    }
}
