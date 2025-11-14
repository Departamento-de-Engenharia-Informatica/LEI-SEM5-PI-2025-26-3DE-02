import { IStaffMemberRepository } from '@/domain/staff-member/repositories/IStaffMemberRepository';
import { StaffMember } from '@/domain/staff-member/entities/StaffMember';

export class UpdateStaffMemberUseCase {
  constructor(private repository: IStaffMemberRepository) {}

  async execute(staffMember: StaffMember): Promise<StaffMember> {
    if (!staffMember.id) {
      throw new Error("Staff Member ID is required for update");
    }
    return await this.repository.update(staffMember);
  }
}

