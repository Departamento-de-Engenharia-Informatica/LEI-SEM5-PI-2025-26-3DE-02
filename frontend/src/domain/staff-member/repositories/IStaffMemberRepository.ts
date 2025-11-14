import { StaffMember } from '@/domain/staff-member/entities/StaffMember';

export interface IStaffMemberRepository {
  findAll(): Promise<StaffMember[]>;
  findById(id: string): Promise<StaffMember>;
  create(staffMember: Omit<StaffMember, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<StaffMember>;
  update(staffMember: StaffMember): Promise<StaffMember>;
  delete(id: string): Promise<void>;
  deactivate(id: string): Promise<void>;
  activate(id: string): Promise<void>;
}

