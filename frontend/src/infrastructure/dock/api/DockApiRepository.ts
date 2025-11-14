import api from "@/infrastructure/api";
import { IDockRepository } from '@/domain/dock/repositories/IDockRepository';
import { Dock } from '@/domain/dock/entities/Dock';

export class DockApiRepository implements IDockRepository {
  private readonly basePath = "/dock";

  async findAll(): Promise<Dock[]> {
    const response = await api.get(this.basePath);
    return response.data;
  }

  async findById(id: number): Promise<Dock> {
    const response = await api.get(`${this.basePath}/${id}`);
    return response.data;
  }

  async create(dock: Dock): Promise<Dock> {
    const response = await api.post(this.basePath, dock);
    return response.data;
  }

  async update(dock: Dock): Promise<Dock> {
    if (!dock.id) throw new Error("Dock ID is required for update");
    const response = await api.put(`${this.basePath}/${dock.id}`, dock);
    return response.data;
  }

  async delete(id: number): Promise<void> {
    await api.delete(`${this.basePath}/${id}`);
  }
}

