import { IDockRepository } from '@/domain/dock/repositories/IDockRepository';
import { Dock } from '@/domain/dock/entities/Dock';

export class UpdateDockUseCase {
  constructor(private repository: IDockRepository) {}

  async execute(dock: Dock): Promise<Dock> {
    if (!dock.id) {
      throw new Error("Dock ID is required for update");
    }
    return await this.repository.update(dock);
  }
}



