import api from "@/infrastructure/api";
import { IQualificationRepository } from '@/domain/qualification/repositories/IQualificationRepository';
import { Qualification } from '@/domain/qualification/entities/Qualification';

interface QualificationDto {
  id: { value: string };
  code: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

function mapQualificationDtoToQualification(dto: QualificationDto): Qualification {
  return {
    id: dto.id.value,
    code: dto.code,
    name: dto.name,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

export class QualificationApiRepository implements IQualificationRepository {
  private readonly basePath = "/Qualifications";

  async findAll(): Promise<Qualification[]> {
    const response = await api.get<QualificationDto[]>(this.basePath);
    return response.data.map(mapQualificationDtoToQualification);
  }

  async findById(id: string): Promise<Qualification> {
    const response = await api.get<QualificationDto>(`${this.basePath}/${id}`);
    return mapQualificationDtoToQualification(response.data);
  }

  async create(qualification: Omit<Qualification, 'id' | 'createdAt' | 'updatedAt'>): Promise<Qualification> {
    const response = await api.post<QualificationDto>(this.basePath, {
      code: qualification.code,
      name: qualification.name,
    });
    return mapQualificationDtoToQualification(response.data);
  }

  async update(qualification: Qualification): Promise<Qualification> {
    if (!qualification.id) throw new Error("Qualification ID is required for update");
    const response = await api.put<QualificationDto>(`${this.basePath}/${qualification.id}`, {
      id: qualification.id,
      code: qualification.code,
      name: qualification.name,
    });
    return mapQualificationDtoToQualification(response.data);
  }

  async delete(id: string): Promise<void> {
    await api.delete(`${this.basePath}/${id}`);
  }
}

