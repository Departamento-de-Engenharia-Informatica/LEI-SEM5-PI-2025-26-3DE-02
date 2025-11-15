import { z } from "zod";

export const organizationValidationSchema = z.object({
  id: z.string()
    .min(1, 'Organization ID is required')
    .max(50, 'Organization ID must be at most 50 characters'),
  legalName: z.string()
    .min(1, 'Legal Name is required')
    .max(100, 'Legal Name must be at most 100 characters'),
  alternativeName: z.string()
    .min(1, 'Alternative Name is required')
    .max(100, 'Alternative Name must be at most 100 characters'),
  taxNumber: z.string()
    .min(1, 'Tax Number is required'),
  street: z.string()
    .min(1, 'Street is required')
    .max(100, 'Street must be at most 100 characters'),
  city: z.string()
    .min(1, 'City is required')
    .max(100, 'City must be at most 100 characters'),
  country: z.string()
    .min(1, 'Country is required')
    .max(100, 'Country must be at most 100 characters'),
  representativeId: z.coerce.number().optional(),
}).refine(
  (data) => data.representativeId != undefined,
  {
    message: 'An Organization must have at least one representative',
    path: ['representativeId'],
  }
)

export type OrganizationValidationData = z.infer<typeof organizationValidationSchema>;

export const organizationDefaultValues: OrganizationValidationData = {
  id: "",
  legalName: "",
  alternativeName: "",
  taxNumber: "",
  street: "",
  city: "",
  country: "",
  representativeId: undefined,
};

