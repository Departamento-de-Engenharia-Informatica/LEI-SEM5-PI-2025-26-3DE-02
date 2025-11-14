import { IDockRepository } from '@/domain/dock/repositories/IDockRepository';
import { Dock } from '@/domain/dock/entities/Dock';

export class CreateDockUseCase {
  constructor(private repository: IDockRepository) {}

  async execute(dock: Dock): Promise<Dock> {
    return await this.repository.create(dock);
  }
}



