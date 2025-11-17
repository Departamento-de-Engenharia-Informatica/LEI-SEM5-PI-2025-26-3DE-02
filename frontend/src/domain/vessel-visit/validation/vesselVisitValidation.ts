import { z } from 'zod';

export const crewMemberSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(200, 'Name cannot exceed 200 characters'),
  citizenID: z.string()
    .min(1, 'Citizen ID is required')
    .max(20, 'Citizen ID cannot exceed 20 characters')
    .regex(/^[a-zA-Z0-9]{1,20}$/, 'Citizen ID must be alphanumeric'),
  nationality: z.string().min(2, 'Nationality must be at least 2 characters').max(100, 'Nationality cannot exceed 100 characters'),
});

export const containerSchema = z.object({
  containerID: z.string()
    .min(1, 'Container ID is required')
    .regex(/^[A-Z]{3}U\d{6}\d$/, 'Container ID must comply with ISO 6346 format (e.g., MSKU3881445)'),
  cargoDescription: z.string().min(1, 'Cargo description is required').max(500, 'Cargo description cannot exceed 500 characters'),
  cargoType: z.enum(['General', 'Reefer', 'Hazmat', 'Oversized', 'Electronics', 'Other']),
  bay: z.coerce.number().int().positive('Bay must be a positive integer'),
  row: z.coerce.number().int().positive('Row must be a positive integer'),
  tier: z.coerce.number().int().positive('Tier must be a positive integer'),
});

export const cargoManifestSchema = z.object({
  manifestType: z.enum(['Loading', 'Unloading']),
  containers: z.array(containerSchema).min(1, 'At least one container is required'),
});

export const vesselVisitValidationSchema = z.object({
  imoNumber: z.string()
    .min(7, 'IMO number must be at least 7 characters')
    .regex(/^IMO\s?\d{7}$/, 'IMO number must be in format IMO followed by 7 digits'),
  estimatedArrival: z.string().min(1, 'Estimated arrival is required'),
  estimatedDeparture: z.string().min(1, 'Estimated departure is required'),
  crewMembers: z.array(crewMemberSchema).optional(),
  cargoManifests: z.array(cargoManifestSchema).optional(),
}).refine(
  (data) => {
    const arrival = new Date(data.estimatedArrival);
    const departure = new Date(data.estimatedDeparture);
    return departure > arrival;
  },
  {
    message: 'Estimated departure must be after estimated arrival',
    path: ['estimatedDeparture'],
  }
);

export type VesselVisitValidationData = z.infer<typeof vesselVisitValidationSchema>;

export const vesselVisitDefaultValues: Partial<VesselVisitValidationData> = {
  imoNumber: '',
  estimatedArrival: '',
  estimatedDeparture: '',
  crewMembers: [],
  cargoManifests: [],
};

export const approveVesselVisitSchema = z.object({
  dockId: z.number().positive('Dock ID is required'),
});

export const rejectVesselVisitSchema = z.object({
  rejectionReason: z.string().min(10, 'Rejection reason must be at least 10 characters'),
});

