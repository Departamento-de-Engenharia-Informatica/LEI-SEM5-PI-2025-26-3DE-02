import { IDockRepository } from '@/domain/dock/repositories/IDockRepository';
import { Dock } from '@/domain/dock/entities/Dock';

export class GetDockByIdUseCase {
  constructor(private repository: IDockRepository) {}

  async execute(id: number): Promise<Dock> {
    return await this.repository.findById(id);
  }
}



