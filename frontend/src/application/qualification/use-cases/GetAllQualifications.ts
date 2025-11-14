import { IQualificationRepository } from '@/domain/qualification/repositories/IQualificationRepository';
import { Qualification } from '@/domain/qualification/entities/Qualification';

export class GetAllQualificationsUseCase {
    constructor(private repository: IQualificationRepository) {}

    async execute(): Promise<Qualification[]> {
        return await this.repository.findAll();
    }
}