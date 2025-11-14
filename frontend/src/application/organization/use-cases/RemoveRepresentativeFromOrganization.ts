import { IOrganizationRepository } from '@/domain/organization/repositories/IOrganizationRepository';
import { Organization } from '@/domain/organization/entities/Organization';

export class RemoveRepresentativeFromOrganizationUseCase {
  constructor(private repository: IOrganizationRepository) {}

  async execute(organizationId: string, representativeId: number): Promise<Organization> {
    if (!organizationId || organizationId.trim() === '') {
      throw new Error("Valid Organization ID is required");
    }
    if (!representativeId || representativeId <= 0) {
      throw new Error("Valid Representative ID is required");
    }
    return await this.repository.removeRepresentative(organizationId, representativeId);
  }
}

