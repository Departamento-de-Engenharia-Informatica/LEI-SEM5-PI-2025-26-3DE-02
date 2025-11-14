import { IStaffMemberRepository } from '@/domain/staff-member/repositories/IStaffMemberRepository';
import { StaffMember } from '@/domain/staff-member/entities/StaffMember';

export class CreateStaffMemberUseCase {
  constructor(private repository: IStaffMemberRepository) {}

  async execute(staffMember: Omit<StaffMember, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<StaffMember> {
    return await this.repository.create(staffMember);
  }
}

