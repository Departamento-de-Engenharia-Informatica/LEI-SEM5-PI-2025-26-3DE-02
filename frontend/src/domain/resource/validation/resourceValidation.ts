import { z } from 'zod';

export const resourceValidationSchema = z.object({
    id: z.number().optional(),
    code: z
        .string()
        .min(1, 'Code is required')
        .max(50, 'Code cannot exceed 50 characters')
        .regex(/^[a-zA-Z0-9]*$/, 'Code must be alphanumeric'),
    description: z.string()
      .min(1, 'Description is required')
      .max(500, 'Description cannot exceed 500 characters'),
    kind: z.enum(['Crane_Fixed', 'Crane_Mobile', 'Truck', 'Other']),
    assignedArea: z.string()
      .max(200, 'Assigned area cannot exceed 200 characters')
      .optional(),
    setupTimeMinutes: z
        .coerce.number({ invalid_type_error: 'Setup time must be a number' })
        .min(0, 'Setup time cannot be negative')
        .max(1440, 'Setup time cannot exceed 1440 minutes'),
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
}).refine((data) => {
    // Crane types require containersPerHour
    if (data.kind === 'Crane_Fixed' || data.kind === 'Crane_Mobile') {
        return data.containersPerHour !== undefined && data.containersPerHour > 0;
    }
    return true;
}, {
    message: 'Containers per hour is required for crane types',
    path: ['containersPerHour'],
}).refine((data) => {
    // Truck requires containersPerTrip and averageSpeedKmPerHour
    if (data.kind === 'Truck') {
        return data.containersPerTrip !== undefined && data.containersPerTrip > 0;
    }
    return true;
}, {
    message: 'Containers per trip is required for trucks',
    path: ['containersPerTrip'],
}).refine((data) => {
    // Truck requires containersPerTrip and averageSpeedKmPerHour
    if (data.kind === 'Truck') {
        return data.averageSpeedKmPerHour !== undefined && data.averageSpeedKmPerHour > 0;
    }
    return true;
}, {
    message: 'Average speed is required for trucks',
    path: ['averageSpeedKmPerHour'],
}).refine((data) => {
    // Other requires capacityDescription
    if (data.kind === 'Other') {
        return data.capacityDescription !== undefined && data.capacityDescription.trim().length > 0;
    }
    return true;
}, {
    message: 'Capacity description is required for other resource types',
    path: ['capacityDescription'],
});

export type ResourceValidationData = z.infer<typeof resourceValidationSchema>;

export const resourceDefaultValues: ResourceValidationData = {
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

