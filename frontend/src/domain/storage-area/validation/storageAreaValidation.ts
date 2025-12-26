import { z } from "zod";

export const storageAreaValidationSchema = z.object({
  type: z.enum(['Yard', 'Warehouse'], {
    required_error: 'Storage area type is required',
  }),
  location: z
    .string()
    .min(1, 'Location is required')
    .max(200, 'Location must be at most 200 characters'),
  maxCapacityTEU: z.coerce
    .number()
    .min(1, 'Maximum capacity must be greater than zero'),
  currentOccupancyTEU: z.coerce
    .number()
    .min(0, 'Current occupancy cannot be negative'),
  servesAllDocks: z.boolean(),
  associatedDocks: z.array(z.number()).default([]),
  distanceToDock: z.record(z.string(), z.number()).default({}),
  x: z.number().optional().default(0),
  y: z.number().optional().default(0),
  z: z.number().optional().default(0),
  rotation: z.number().optional().default(0),
}).refine(
  (data) => data.currentOccupancyTEU <= data.maxCapacityTEU,
  {
    message: 'Current occupancy cannot exceed max capacity',
    path: ['currentOccupancyTEU'],
  }
).refine(
  (data) => data.servesAllDocks || (data.associatedDocks.length > 0),
  {
    message: 'At least one associated dock must be selected if not serving all docks',
    path: ['associatedDocks'],
  }
)

export type StorageAreaValidationData = z.infer<typeof storageAreaValidationSchema>;

export const storageAreaDefaultValues: StorageAreaValidationData = {
  type: 'Yard',
  location: '',
  maxCapacityTEU: 0,
  currentOccupancyTEU: 0,
  servesAllDocks: true,
  associatedDocks: [],
  distanceToDock: {},
  x: 0,
  y: 0,
  z: 0,
  rotation: 0,
};

