import { z } from "zod";

export const dockValidationSchema = z.object({
  name: z
    .string()
    .min(1, 'Dock name is required')
    .max(100, 'Name must be at most 100 characters'),
  terminal: z
    .string()
    .min(1, 'Terminal is required')
    .max(100, 'Terminal must be at most 100 characters'),
  berth: z
    .string()
    .min(1, 'Berth is required')
    .max(100, 'Berth must be at most 100 characters'),
  x: z.coerce.number(),
  y: z.coerce.number(),
  z: z.coerce.number(),
  rotation: z.coerce.number().default(0),
  length: z.coerce.number().min(0.01, 'Length must be positive'),
  depth: z.coerce.number().min(0.01, 'Depth must be positive'),
  maxDraft: z.coerce.number().min(0.01, 'Max draft must be positive'),
  numberOfSTSCranes: z.coerce.number().min(0, 'Number of STS cranes must be positive'),
  allowedVesselTypeIds: z.array(z.coerce.number()).optional(),
});

export type DockValidationData = z.infer<typeof dockValidationSchema>;

export const dockDefaultValues: DockValidationData = {
  name: '',
  terminal: '',
  berth: '',
  x: 0,
  y: 0,
  z: 0,
  rotation: 0,
  length: 0,
  depth: 0,
  maxDraft: 0,
  numberOfSTSCranes: 0,
  allowedVesselTypeIds: [],
};

