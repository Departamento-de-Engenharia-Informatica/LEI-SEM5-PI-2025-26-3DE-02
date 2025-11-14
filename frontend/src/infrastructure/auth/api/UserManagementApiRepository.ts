import api from '@/infrastructure/api';
import { IUserManagementRepository } from '@/domain/auth/repositories/IUserManagementRepository';
import { UserManagement, UpdateUserRoleRequest, CreateUserRequest } from '@/domain/auth/entities/UserManagement';

export class UserManagementApiRepository implements IUserManagementRepository {
  private readonly basePath = '/user';

  async getAllUsers(): Promise<UserManagement[]> {
    const response = await api.get<UserManagement[]>(this.basePath);
    return response.data.map(user => ({
      ...user,
      createdAt: new Date(user.createdAt),
      lastLoginAt: user.lastLoginAt ? new Date(user.lastLoginAt) : null,
    }));
  }

  async getUserById(id: string): Promise<UserManagement> {
    const response = await api.get<UserManagement>(`${this.basePath}/${id}`);
    return {
      ...response.data,
      createdAt: new Date(response.data.createdAt),
      lastLoginAt: response.data.lastLoginAt ? new Date(response.data.lastLoginAt) : null,
    };
  }

  async createUser(request: CreateUserRequest): Promise<UserManagement> {
    const response = await api.post<UserManagement>(this.basePath, request);
    return {
      ...response.data,
      createdAt: new Date(response.data.createdAt),
      lastLoginAt: response.data.lastLoginAt ? new Date(response.data.lastLoginAt) : null,
    };
  }

  async updateUserRole(id: string, request: UpdateUserRoleRequest): Promise<UserManagement> {
    const response = await api.put<UserManagement>(`${this.basePath}/${id}/role`, request);
    return {
      ...response.data,
      createdAt: new Date(response.data.createdAt),
      lastLoginAt: response.data.lastLoginAt ? new Date(response.data.lastLoginAt) : null,
    };
  }

  async deleteUser(id: string): Promise<void> {
    await api.delete(`${this.basePath}/${id}`);
  }

  async cancelActivation(id: string): Promise<void> {
    await api.post(`${this.basePath}/${id}/cancel-activation`);
  }
}
