import { IStaffMemberRepository } from '@/domain/staff-member/repositories/IStaffMemberRepository';

export class DeactivateStaffMemberUseCase {
  constructor(private repository: IStaffMemberRepository) {}

  async execute(id: string): Promise<void> {
    if (!id || id.trim() === '') {
      throw new Error("Valid Staff Member ID is required");
    }
    return await this.repository.deactivate(id);
  }
}

