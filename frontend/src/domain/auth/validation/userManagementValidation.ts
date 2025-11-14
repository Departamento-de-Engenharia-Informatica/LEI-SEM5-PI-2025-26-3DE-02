import { z } from 'zod';

export const userManagementValidationSchema = z.object({
  role: z.enum(['NoPermission', 'Administrator', 'PortAuthorityOfficer', 'ShippingAgent', 'LogisticsOperator'], {
    required_error: 'Role is required',
    invalid_type_error: 'Invalid role selected',
  }),
});

export const createUserValidationSchema = z.object({
  email: z.string().email('Invalid email address').min(1, 'Email is required'),
  name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
  role: z.enum(['NoPermission', 'Administrator', 'PortAuthorityOfficer', 'ShippingAgent', 'LogisticsOperator'], {
    required_error: 'Role is required',
    invalid_type_error: 'Invalid role selected',
  }),
});

export type UserManagementValidationData = z.infer<typeof userManagementValidationSchema>;
export type CreateUserValidationData = z.infer<typeof createUserValidationSchema>;

export const userManagementDefaultValues: UserManagementValidationData = {
  role: 'NoPermission',
};

export const createUserDefaultValues: CreateUserValidationData = {
  email: '',
  name: '',
  role: 'NoPermission',
};
