import { z } from 'zod';

export const staffMemberValidationSchema = z.object({
  id: z.string()
    .min(1, 'Mecanographic number is required'),
  shortName: z.string()
    .min(1, 'Short name is required')
    .max(100, 'Short name must be at most 100 characters'),
  email: z.string()
    .email('Invalid email format'),
  phone: z.string()
    .min(1, 'Phone is required')
    .max(20, 'Phone must be at most 20 characters'),
  qualifications: z.array(z.string()).optional(),
  daysOfWeek: z.array(z.number())
    .min(1, 'At least one day must be selected'),
  startHour: z.string()
    .min(1, 'Start hour is required'),
  endHour: z.string()
    .min(1, 'End hour is required'),
});

export type StaffMemberValidationData = z.infer<typeof staffMemberValidationSchema>;

export const staffMemberDefaultValues: StaffMemberValidationData = {
  id: '',
  shortName: '',
  email: '',
  phone: '',
  qualifications: [],
  daysOfWeek: [],
  startHour: '',
  endHour: '',
};

