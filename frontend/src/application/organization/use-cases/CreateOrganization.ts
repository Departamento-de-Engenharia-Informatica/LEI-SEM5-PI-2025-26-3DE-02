import { IOrganizationRepository } from '@/domain/organization/repositories/IOrganizationRepository';
import { Organization } from '@/domain/organization/entities/Organization';

export class CreateOrganizationUseCase {
  constructor(private repository: IOrganizationRepository) {}

  async execute(organization: Organization): Promise<Organization> {
      return await this.repository.create(organization);
  }
}
