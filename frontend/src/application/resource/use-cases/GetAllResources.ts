import { IResourceRepository } from '@/domain/resource/repositories/IResourceRepository';
import { Resource } from '@/domain/resource/entities/Resource';

export class GetAllResourcesUseCase {
  constructor(private repository: IResourceRepository) {}

  async execute(): Promise<Resource[]> {
    return await this.repository.findAll();
  }
}