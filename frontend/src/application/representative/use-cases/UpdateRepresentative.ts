import { IRepresentativeRepository } from '@/domain/representative/repositories/IRepresentativeRepository';
import { Representative } from '@/domain/representative/entities/Representative';

export class UpdateRepresentativeUseCase {
  constructor(private repository: IRepresentativeRepository) {}

  async execute(representative: Representative): Promise<Representative> {
    if (!representative.citizenId) {
      throw new Error("Citizen ID is required for update");
    }
    return await this.repository.update(representative);
  }
}

