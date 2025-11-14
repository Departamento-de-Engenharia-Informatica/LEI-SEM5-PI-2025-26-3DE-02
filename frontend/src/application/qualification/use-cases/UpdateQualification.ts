import { IQualificationRepository } from '@/domain/qualification/repositories/IQualificationRepository';
import { Qualification } from '@/domain/qualification/entities/Qualification';

export class UpdateQualificationUseCase {
  constructor(private repository: IQualificationRepository) {}

  async execute(qualification: Qualification): Promise<Qualification> {
    if (!qualification.id) {
      throw new Error("Qualification ID is required for update");
    }
    return await this.repository.update(qualification);
  }
}

