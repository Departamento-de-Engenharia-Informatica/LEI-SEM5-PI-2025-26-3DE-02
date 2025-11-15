import { z } from "zod";

export const representativeValidationSchema = z.object({
  citizenId: z.coerce.number()
    .min(1, 'Citizen ID is required'),
  name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters'),
  nationality: z.string()
    .min(1, 'Nationality is required')
    .max(100, 'Nationality must be at most 100 characters'),
  email: z.string()
    .min(1, 'Email is required')
    .email('Invalid email format')
    .max(100, 'Email must be at most 100 characters'),
  phoneNumber: z.string()
    .min(1, 'Phone number is required')
    .max(20, 'Phone number must be at most 20 characters'),
  shippingAgentOrganizationId: z.string().optional(),
});

export type RepresentativeValidationData = z.infer<typeof representativeValidationSchema>;

export const representativeDefaultValues: RepresentativeValidationData = {
  citizenId: 0,
  name: "",
  nationality: "",
  email: "",
  phoneNumber: "",
  shippingAgentOrganizationId: "",
};

