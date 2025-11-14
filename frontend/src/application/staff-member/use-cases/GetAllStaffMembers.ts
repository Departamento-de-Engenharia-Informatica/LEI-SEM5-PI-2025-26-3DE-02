import { IStaffMemberRepository } from '@/domain/staff-member/repositories/IStaffMemberRepository';
import { StaffMember } from '@/domain/staff-member/entities/StaffMember';

export class GetAllStaffMembersUseCase {
  constructor(private repository: IStaffMemberRepository) {}

  async execute(): Promise<StaffMember[]> {
    return await this.repository.findAll();
  }
}