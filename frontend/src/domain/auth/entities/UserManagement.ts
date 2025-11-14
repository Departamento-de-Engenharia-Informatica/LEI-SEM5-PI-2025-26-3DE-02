import { Role } from './User';

export interface UserManagement {
  id: string;
  googleId: string;
  email: string;
  name: string;
  role: Role;
  createdAt: Date;
  lastLoginAt: Date | null;
  isActive: boolean;
}

export interface UpdateUserRoleRequest {
  role: Role;
}

export interface CreateUserRequest {
  email: string;
  name: string;
  role: Role;
}

export interface ActivationLinkRequest {
  userId: string;
}
