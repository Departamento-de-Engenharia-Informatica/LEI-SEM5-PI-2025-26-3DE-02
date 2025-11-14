import { IOrganizationRepository } from '@/domain/organization/repositories/IOrganizationRepository';
import { Organization } from '@/domain/organization/entities/Organization';

export class GetOrganizationByIdUseCase {
  constructor(private repository: IOrganizationRepository) {}

  async execute(id: string): Promise<Organization> {
    if (!id || id.trim() === '') {
      throw new Error("Valid Organization ID is required");
    }

    return await this.repository.findById(id);
  }
}

