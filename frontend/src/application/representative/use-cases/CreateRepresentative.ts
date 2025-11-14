import { IRepresentativeRepository } from '@/domain/representative/repositories/IRepresentativeRepository';
import { Representative } from '@/domain/representative/entities/Representative';

export class CreateRepresentativeUseCase {
  constructor(private repository: IRepresentativeRepository) {}

  async execute(representative: Representative): Promise<Representative> {
    return await this.repository.create(representative);
  }
}

