import { z } from "zod";

export const vesselRecordValidationSchema = z.object({
  imoNumber: z.string().regex(/^\d{6}$/, 'IMO Number must be exactly 6 digits'),
  name: z
    .string()
    .min(1, 'Vessel Record name is required')
    .max(100, 'Name must be at most 100 characters'),
  vesselOwner: z
    .string()
    .min(1, 'Vessel Owner is required')
    .max(100, 'Vessel Owner must be at most 100 characters'),
  vesselOperator: z
    .string()
    .min(1, 'Vessel Operator is required')
    .max(100, 'Vessel Operator must be at most 100 characters'),
  length: z.coerce.number().min(0.01, 'Length must be positive.'),
  beam: z.coerce.number().min(0.01, 'Beam must be positive.'),
  draft: z.coerce.number().min(0.01, 'Draft must be positive.'),
  vesselTypeId: z.coerce.number().min(1, 'Vessel Type is required'),
}).refine(
  (data) => data.beam < data.length,
  {
    message: 'Beam cannot be greater than length.',
    path: ['beam'],
  }
).refine(
  (data) => data.draft < data.beam/2,
  {
    message: 'Draft is unrealistically large compared to beam.',
    path: ['draft'],
  }
)

export type VesselRecordValidationData = z.infer<typeof vesselRecordValidationSchema>;

export const vesselRecordDefaultValues: VesselRecordValidationData = {
  imoNumber: '',
  name: '',
  vesselOwner: '',
  vesselOperator: '',
  length: 0,
  beam: 0,
  draft: 0,
  vesselTypeId: 0,
};

