import { Organization } from '@/domain/organization/entities/Organization';

export interface IOrganizationRepository {
  findAll(): Promise<Organization[]>;
  findById(id: string): Promise<Organization>;
  create(organization: Organization): Promise<Organization>;
  update(organization: Organization): Promise<Organization>;
  delete(id: string): Promise<void>;
  addRepresentative(organizationId: string, representativeId: number): Promise<Organization>;
  removeRepresentative(organizationId: string, representativeId: number): Promise<Organization>;
}

