import api from '@/services/api';

export interface StaffMember {
  id?: string;
  shortName: string;
  email: string;
  phone: string;
  qualifications: string[];
  daysOfWeek: number[];
  startHour: string;
  endHour: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStaffMemberDto {
  id?: string;
  shortName: string;
  email: string;
  phone: string;
  qualifications?: string[];
  daysOfWeek: number[];
  startHour: string;
  endHour: string;
}

export interface UpdateStaffMemberDto {
  shortName: string;
  email: string;
  phone: string;
  qualifications?: string[];
  daysOfWeek: number[];
  startHour: string;
  endHour: string;
}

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

export const staffMemberService = {
  getAll: async (): Promise<StaffMember[]> => {
    const response = await api.get("/StaffMember");
    const data = response.data as any[];
    return data.map(mapStaffMember);
  },
  create: async (dto: CreateStaffMemberDto): Promise<StaffMember> => {
    const response = await api.post("/StaffMember", dto);
    return mapStaffMember(response.data);
  },
  update: async (data: { id?: string } & UpdateStaffMemberDto): Promise<StaffMember> => {
    const id = (data as any).id;
    if (!id) {
      throw new Error('Missing id for staff member update');
    }
    const { id: _id, ...dto } = data as any;
    const response = await api.put(`/StaffMember/${id}`, dto as UpdateStaffMemberDto);
    return mapStaffMember(response.data);
  },
  deactivateStaffMember: async (id: string): Promise<void> => {
    const response = await api.patch(`/StaffMember/${id}/deactivate`);
    return response.data;
  },
  activateStaffMember: async (id: string): Promise<void> => {
    const response = await api.patch(`/StaffMember/${id}/reactivate`);
    return response.data;
  },
};