import api from "@/infrastructure/api";
import { IStaffMemberRepository } from '@/domain/staff-member/repositories/IStaffMemberRepository';
import { StaffMember } from '@/domain/staff-member/entities/StaffMember';

const dayNameToNumber: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

function normalizeDaysOfWeek(value: any): number[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => {
      if (typeof v === 'number') return v;
      if (typeof v === 'string') {
        const key = v.toLowerCase();
        if (key in dayNameToNumber) return dayNameToNumber[key];
        const parsed = parseInt(v, 10);
        if (!isNaN(parsed)) return parsed;
      }
      return null;
    })
    .filter((n): n is number => typeof n === 'number')
    .sort((a, b) => a - b);
}

function mapStaffMember(data: any): StaffMember {
  return {
    id: data.id,
    shortName: data.shortName,
    email: data.email,
    phone: data.phone,
    qualifications: Array.isArray(data.qualifications) ? data.qualifications : [],
    daysOfWeek: normalizeDaysOfWeek(data.daysOfWeek),
    startHour: data.startHour,
    endHour: data.endHour,
    status: data.status,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export class StaffMemberApiRepository implements IStaffMemberRepository {
  private readonly basePath = "/StaffMember";

  async findAll(): Promise<StaffMember[]> {
    const response = await api.get(this.basePath);
    const data = response.data as any[];
    return data.map(mapStaffMember);
  }

  async findById(id: string): Promise<StaffMember> {
    const response = await api.get(`${this.basePath}/${id}`);
    return mapStaffMember(response.data);
  }

  async create(staffMember: Omit<StaffMember, 'status' | 'createdAt' | 'updatedAt'>): Promise<StaffMember> {
    const response = await api.post(this.basePath, {
      id: staffMember.id,
      shortName: staffMember.shortName,
      email: staffMember.email,
      phone: staffMember.phone,
      qualifications: staffMember.qualifications || [],
      daysOfWeek: staffMember.daysOfWeek,
      startHour: staffMember.startHour,
      endHour: staffMember.endHour,
    });
    return mapStaffMember(response.data);
  }

  async update(staffMember: StaffMember): Promise<StaffMember> {
    if (!staffMember.id) throw new Error("Staff Member ID is required for update");
    const response = await api.put(`${this.basePath}/${staffMember.id}`, {
      shortName: staffMember.shortName,
      email: staffMember.email,
      phone: staffMember.phone,
      qualifications: staffMember.qualifications || [],
      daysOfWeek: staffMember.daysOfWeek,
      startHour: staffMember.startHour,
      endHour: staffMember.endHour,
    });
    return mapStaffMember(response.data);
  }

  async delete(id: string): Promise<void> {
    await api.delete(`${this.basePath}/${id}`);
  }

  async deactivate(id: string): Promise<void> {
    await api.patch(`${this.basePath}/${id}/deactivate`);
  }

  async activate(id: string): Promise<void> {
    await api.patch(`${this.basePath}/${id}/reactivate`);
  }
}

