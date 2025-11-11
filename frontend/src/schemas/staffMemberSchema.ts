import { z } from 'zod';

export const staffMemberSchema = z.object({
  id: z.string().optional(),
  shortName: z.string().min(1, 'Short name is required').max(100),
  email: z.string().email('Invalid email'),
  phone: z.string().min(1, 'Phone is required'),
  qualifications: z.array(z.string()).optional(),
  daysOfWeek: z.array(z.number()).min(1, 'At least one day must be selected'),
  startHour: z.string().min(1, 'Start hour is required'),
  endHour: z.string().min(1, 'End hour is required'),
});

export type StaffFormValues = z.infer<typeof staffMemberSchema>;

export const staffMemberDefaultValues: StaffFormValues = {
  shortName: '',
  email: '',
  phone: '',
  qualifications: [],
  daysOfWeek: [],
  startHour: '',
  endHour: '',
};
