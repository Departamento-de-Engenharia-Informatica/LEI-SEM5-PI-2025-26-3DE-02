import { Qualification } from '@/domain/qualification/entities/Qualification';

export interface IQualificationRepository {
  findAll(): Promise<Qualification[]>;
  findById(id: string): Promise<Qualification>;
  create(qualification: Omit<Qualification, 'id' | 'createdAt' | 'updatedAt'>): Promise<Qualification>;
  update(qualification: Qualification): Promise<Qualification>;
  delete(id: string): Promise<void>;
}

