import { Representative } from '@/domain/representative/entities/Representative';

export interface IRepresentativeRepository {
  findAll(): Promise<Representative[]>;
  findById(citizenId: number): Promise<Representative>;
  create(representative: Representative): Promise<Representative>;
  update(representative: Representative): Promise<Representative>;
  delete(citizenId: number): Promise<void>;
  deactivate(citizenId: number): Promise<void>;
  activate(citizenId: number): Promise<void>;
}

