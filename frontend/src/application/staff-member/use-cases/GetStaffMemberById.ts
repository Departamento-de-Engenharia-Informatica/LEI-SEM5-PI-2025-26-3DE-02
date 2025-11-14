import { IStaffMemberRepository } from '@/domain/staff-member/repositories/IStaffMemberRepository';
import { StaffMember } from '@/domain/staff-member/entities/StaffMember';

export class GetStaffMemberByIdUseCase {
  constructor(private repository: IStaffMemberRepository) {}

  async execute(id: string): Promise<StaffMember> {
    if (!id || id.trim() === '') {
      throw new Error("Valid Staff Member ID is required");
    }

    return await this.repository.findById(id);
  }
}

