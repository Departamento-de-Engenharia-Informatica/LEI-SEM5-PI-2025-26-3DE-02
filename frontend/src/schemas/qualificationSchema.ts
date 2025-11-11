import { z } from 'zod';

export const qualificationSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(1, 'Code is required').max(50, 'Max length is 50'),
  name: z.string().min(1, 'Name is required').max(200, 'Max length is 200'),
});

export type QualificationFormValues = z.infer<typeof qualificationSchema>;

export const qualificationDefaultValues: QualificationFormValues = {
  code: '',
  name: '',
}