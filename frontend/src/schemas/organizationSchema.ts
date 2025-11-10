import { z } from "zod";

export const organizationSchema = z.object({
  id: z.string().min(1, 'Organization ID is required').max(50, 'Organization ID must be at most 50 characters'),
  legalName: z.string().min(1, 'Organization Legal Name is required').max(100, 'Organization name must be at most 100 characters'),
  alternativeName: z.string().min(1, 'Organization Legal Name is required').max(100, 'Alternative Name must be at most 100 characters'),
  taxNumber: z.string().min(1, 'Tax Number is required').max(50, 'Tax Number must be at most 50 characters'),
  street: z.string().min(1, 'Street is required').max(100, 'Street must be at most 100 characters'),
  city: z.string().min(1, 'City is required').max(100, 'City must be at most 100 characters'),
  country: z.string().min(1, 'Country is required').max(100, 'Country must be at most 100 characters'),
  representativeId: z.coerce.number().optional(),
});

export type OrganizationFormValues = z.infer<typeof organizationSchema>;

export const organizationDefaultValues: OrganizationFormValues = {
  id: "",
  legalName: "",
  alternativeName: "",
  taxNumber: "",
  street: "",
  city: "",
  country: "",
  representativeId: undefined,
};