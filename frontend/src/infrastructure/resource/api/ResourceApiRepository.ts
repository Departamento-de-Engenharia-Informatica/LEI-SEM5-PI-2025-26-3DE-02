import api from "@/infrastructure/api";
import {
  IResourceRepository,
  CreateResourceData,
  UpdateResourceData
} from '@/domain/resource/repositories/IResourceRepository';
import { Resource, ResourceStatus } from '@/domain/resource/entities/Resource';

export class ResourceApiRepository implements IResourceRepository {
  private readonly basePath = "/resources";

  async findAll(): Promise<Resource[]> {
    const response = await api.get<Resource[]>(this.basePath);
    return response.data;
  }

  async findById(id: number): Promise<Resource> {
    const response = await api.get<Resource>(`${this.basePath}/${id}`);
    return response.data;
  }

  async create(resource: CreateResourceData): Promise<Resource> {
    const response = await api.post<Resource>(this.basePath, resource);
    return response.data;
  }

  async update(resource: UpdateResourceData): Promise<Resource> {
    if (!resource.id) throw new Error("Resource ID is required for update");
    const { id, ...dto } = resource;
    const response = await api.put<Resource>(`${this.basePath}/${id}`, dto);
    return response.data;
  }

  async delete(id: number): Promise<void> {
    await api.delete(`${this.basePath}/${id}`);
  }

  async changeStatus(id: number, status: ResourceStatus): Promise<Resource> {
    const response = await api.patch<Resource>(`${this.basePath}/${id}/status`, { status });
    return response.data;
  }
}

