import { z } from 'zod';

export const qualificationValidationSchema = z.object({
  id: z.string().optional(),
  code: z.string()
    .min(1, 'Code is required')
    .max(50, 'Code must be at most 50 characters'),
  name: z.string()
    .min(1, 'Name is required')
    .max(200, 'Name must be at most 200 characters'),
});

export type QualificationValidationData = z.infer<typeof qualificationValidationSchema>;

export const qualificationDefaultValues: QualificationValidationData = {
  code: '',
  name: '',
};

