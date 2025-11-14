import { IQualificationRepository } from '@/domain/qualification/repositories/IQualificationRepository';
import { Qualification } from '@/domain/qualification/entities/Qualification';

export class GetQualificationByIdUseCase {
  constructor(private repository: IQualificationRepository) {}

  async execute(id: string): Promise<Qualification> {
    if (!id || id.trim() === '') {
      throw new Error("Valid Qualification ID is required");
    }

    return await this.repository.findById(id);
  }
}

