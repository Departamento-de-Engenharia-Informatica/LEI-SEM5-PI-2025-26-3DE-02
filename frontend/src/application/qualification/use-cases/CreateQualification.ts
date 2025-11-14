import { IQualificationRepository } from '@/domain/qualification/repositories/IQualificationRepository';
import { Qualification } from '@/domain/qualification/entities/Qualification';

export class CreateQualificationUseCase {
  constructor(private repository: IQualificationRepository) {}

  async execute(qualification: Omit<Qualification, 'id' | 'createdAt' | 'updatedAt'>): Promise<Qualification> {
    return await this.repository.create(qualification);
  }
}

