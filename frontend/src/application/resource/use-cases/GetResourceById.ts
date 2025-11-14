import { IResourceRepository } from '@/domain/resource/repositories/IResourceRepository';
import { Resource } from '@/domain/resource/entities/Resource';

export class GetResourceByIdUseCase {
  constructor(private repository: IResourceRepository) {}

  async execute(id: number): Promise<Resource> {
    if (!id || id <= 0) {
      throw new Error("Valid Resource ID is required");
    }

    return await this.repository.findById(id);
  }
}

