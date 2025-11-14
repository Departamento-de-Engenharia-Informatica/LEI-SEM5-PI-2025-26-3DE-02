import { IResourceRepository, UpdateResourceData } from '@/domain/resource/repositories/IResourceRepository';
import { Resource } from '@/domain/resource/entities/Resource';

export class UpdateResourceUseCase {
  constructor(private repository: IResourceRepository) {}

  async execute(resource: UpdateResourceData): Promise<Resource> {
    if (!resource.id) {
      throw new Error("Resource ID is required for update");
    }
    return await this.repository.update(resource);
  }
}

