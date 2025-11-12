import { z } from 'zod';

export const resourceSchema = z.object({
  id: z.number().optional(),
  code: z
    .string()
    .min(1, 'Code is required')
    .max(50)
    .regex(/^[a-zA-Z0-9]*$/, 'Code must be alphanumeric'),
  description: z.string().min(1, 'Description is required').max(500),
  kind: z.enum(['Crane_Fixed', 'Crane_Mobile', 'Truck', 'Other']),
  assignedArea: z.string().max(200).optional(),
  setupTimeMinutes: z
    .coerce.number({ invalid_type_error: 'Setup time must be a number' })
    .min(0)
    .max(1440),
  requiredQualificationCodes: z.array(z.string()).optional(),
  containersPerHour: z.preprocess(
    (val) => (val === null || val === '' ? undefined : val),
    z.coerce.number().min(0).optional()
  ),
  containersPerTrip: z.preprocess(
    (val) => (val === null || val === '' ? undefined : val),
    z.coerce.number().min(0).optional()
  ),
  averageSpeedKmPerHour: z.preprocess(
    (val) => (val === null || val === '' ? undefined : val),
    z.coerce.number().min(0).optional()
  ),
  capacityDescription: z.string().optional(),
});

export type ResourceFormValues = z.infer<typeof resourceSchema>;

export const resourceDefaultValues: ResourceFormValues = {
  code: '',
  description: '',
  kind: 'Other',
  assignedArea: '',
  setupTimeMinutes: 0,
  requiredQualificationCodes: [],
  containersPerHour: undefined,
  containersPerTrip: undefined,
  averageSpeedKmPerHour: undefined,
  capacityDescription: '',
};