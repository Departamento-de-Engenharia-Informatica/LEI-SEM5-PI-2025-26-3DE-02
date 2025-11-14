import { IRepresentativeRepository } from '@/domain/representative/repositories/IRepresentativeRepository';

export class DeactivateRepresentativeUseCase {
  constructor(private repository: IRepresentativeRepository) {}

  async execute(citizenId: number): Promise<void> {
    if (!citizenId || citizenId <= 0) {
      throw new Error("Valid Citizen ID is required");
    }
    return await this.repository.deactivate(citizenId);
  }
}

