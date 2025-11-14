import { IResourceRepository, CreateResourceData } from '@/domain/resource/repositories/IResourceRepository';
import { Resource } from '@/domain/resource/entities/Resource';

export class CreateResourceUseCase {
  constructor(private repository: IResourceRepository) {}

  async execute(resource: CreateResourceData): Promise<Resource> {
    return await this.repository.create(resource);
  }
}

