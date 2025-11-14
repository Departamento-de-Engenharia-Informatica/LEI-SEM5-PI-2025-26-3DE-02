import { IOrganizationRepository } from '@/domain/organization/repositories/IOrganizationRepository';
import { Organization } from '@/domain/organization/entities/Organization';

export class UpdateOrganizationUseCase {
  constructor(private repository: IOrganizationRepository) {}

  async execute(organization: Organization): Promise<Organization> {
    if (!organization.id) {
      throw new Error("Organization ID is required for update");
    }
    return await this.repository.update(organization);
  }
}

