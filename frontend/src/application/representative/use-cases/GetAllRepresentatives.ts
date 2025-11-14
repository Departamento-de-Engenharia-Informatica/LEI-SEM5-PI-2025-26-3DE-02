import { IRepresentativeRepository } from '@/domain/representative/repositories/IRepresentativeRepository';
import { Representative } from '@/domain/representative/entities/Representative';

export class GetAllRepresentativesUseCase {
    constructor(private repository: IRepresentativeRepository) {}

    async execute(): Promise<Representative[]> {
        return await this.repository.findAll();
    }
}