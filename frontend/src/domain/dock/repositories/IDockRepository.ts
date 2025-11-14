import { Dock } from '../entities/Dock';

export interface IDockRepository {
  findAll(): Promise<Dock[]>;
  findById(id: number): Promise<Dock>;
  create(dock: Dock): Promise<Dock>;
  update(dock: Dock): Promise<Dock>;
  delete(id: number): Promise<void>;
}


