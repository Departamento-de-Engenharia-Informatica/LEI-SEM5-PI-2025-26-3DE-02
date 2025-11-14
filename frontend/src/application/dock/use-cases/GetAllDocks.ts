import { IDockRepository } from '@/domain/dock/repositories/IDockRepository';
import { Dock } from '@/domain/dock/entities/Dock';

export class GetAllDocksUseCase {
  constructor(private repository: IDockRepository) {}

  async execute(): Promise<Dock[]> {
    return await this.repository.findAll();
  }
}



