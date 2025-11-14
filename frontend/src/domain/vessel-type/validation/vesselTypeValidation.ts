import { z } from "zod";

export const vesselTypeValidationSchema = z.object({
  name: z
    .string()
    .min(1, 'Vessel type name is required')
    .max(100, 'Name must be at most 100 characters'),
  description: z
    .string()
    .min(1, 'Vessel type description is required')
    .max(100, 'Description must be at most 100 characters'),
  capacity: z.coerce.number().min(1, 'Capacity must be at least 1'),
  length: z.coerce.number().min(0.01, 'Length must be at least 0.01'),
  beam: z.coerce.number().min(0.01, 'Beam must be at least 0.01'),
  draft: z.coerce.number().min(0.01, 'Draft must be at least 0.01'),
  maxNumberOfRows: z.coerce.number().min(1, 'Number of rows must be at least 1'),
  maxNumberOfBays: z.coerce.number().min(1, 'Number of bays must be at least 1'),
  maxNumberOfTiers: z.coerce.number().min(1, 'Number of tiers must be at least 1'),
});

export type VesselTypeValidationData = z.infer<typeof vesselTypeValidationSchema>;

export const vesselTypeDefaultValues: VesselTypeValidationData = {
  name: "",
  description: "",
  capacity: 0,
  length: 0,
  beam: 0,
  draft: 0,
  maxNumberOfRows: 0,
  maxNumberOfBays: 0,
  maxNumberOfTiers: 0,
};