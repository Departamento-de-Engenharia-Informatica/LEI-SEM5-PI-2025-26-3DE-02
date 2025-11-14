import { IStaffMemberRepository } from '@/domain/staff-member/repositories/IStaffMemberRepository';
import { StaffMember } from '@/domain/staff-member/entities/StaffMember';

export type CreateStaffMemberDTO = Omit<StaffMember, 'status' | 'createdAt' | 'updatedAt'>;

export class CreateStaffMemberUseCase {
  constructor(private repository: IStaffMemberRepository) {}

  async execute(staffMember: CreateStaffMemberDTO): Promise<StaffMember> {
    return await this.repository.create(staffMember);
  }
}

