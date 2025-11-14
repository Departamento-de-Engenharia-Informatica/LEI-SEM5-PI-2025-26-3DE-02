import { IResourceRepository } from '@/domain/resource/repositories/IResourceRepository';
import { Resource, ResourceStatus } from '@/domain/resource/entities/Resource';

export class ChangeResourceStatusUseCase {
  constructor(private repository: IResourceRepository) {}
  async execute(id: number, status: ResourceStatus): Promise<Resource> {
    if (!id || id <= 0) {
      throw new Error('Valid Resource ID is required');
    }
    if (!status) {
      throw new Error('Valid Resource Status is required');
    }
    return await this.repository.changeStatus(id, status);
  }
}
