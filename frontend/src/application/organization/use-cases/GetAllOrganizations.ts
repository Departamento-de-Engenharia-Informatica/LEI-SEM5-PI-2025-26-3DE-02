import { IOrganizationRepository } from '@/domain/organization/repositories/IOrganizationRepository';
import { Organization } from '@/domain/organization/entities/Organization';

export class GetAllOrganizationsUseCase {
    constructor(private repository: IOrganizationRepository) {}

    async execute(): Promise<Organization[]> {
        return await this.repository.findAll();
    }
}