import { IRepresentativeRepository } from '@/domain/representative/repositories/IRepresentativeRepository';
import { Representative } from '@/domain/representative/entities/Representative';

export class GetRepresentativeByIdUseCase {
  constructor(private repository: IRepresentativeRepository) {}

  async execute(citizenId: number): Promise<Representative> {
    if (!citizenId || citizenId <= 0) {
      throw new Error("Valid Citizen ID is required");
    }

    return await this.repository.findById(citizenId);
  }
}

