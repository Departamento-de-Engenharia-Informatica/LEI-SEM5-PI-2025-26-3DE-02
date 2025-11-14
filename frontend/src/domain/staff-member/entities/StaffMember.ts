export interface StaffMember {
  id: string;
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

export interface StaffMemberAvailability {
  daysOfWeek: number[];
  startHour: string;
  endHour: string;
}

export interface StaffMemberContact {
  email: string;
  phone: string;
}

