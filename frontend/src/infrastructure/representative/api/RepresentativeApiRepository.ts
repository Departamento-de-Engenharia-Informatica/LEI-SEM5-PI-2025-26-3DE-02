import api from "@/infrastructure/api";
import { IRepresentativeRepository } from '@/domain/representative/repositories/IRepresentativeRepository';
import { Representative } from '@/domain/representative/entities/Representative';

interface RepresentativeDto {
  citizenId: number;
  name: string;
  nationality: string;
  email: { value: string; };
  phoneNumber: { value: string; };
  shippingAgentOrganizationId?: string;
  shippingAgentOrganization?: { id: string; name: string };
  status: string;
}

function mapDtoToRepresentative(dto: RepresentativeDto): Representative {
  return {
    citizenId: dto.citizenId,
    name: dto.name,
    nationality: dto.nationality,
    email: dto.email?.value || "",
    phoneNumber: dto.phoneNumber?.value || "",
    shippingAgentOrganizationId: dto.shippingAgentOrganizationId || "",
    shippingAgentOrganization: dto.shippingAgentOrganization,
    status: dto.status,
  };
}

function mapRepresentativeToDto(entity: Representative): any {
  return {
    citizenId: entity.citizenId,
    name: entity.name,
    nationality: entity.nationality,
    email: entity.email,
    phone: entity.phoneNumber,
    shippingAgentOrganizationId: entity.shippingAgentOrganizationId || "",
    shippingAgentOrganization: entity.shippingAgentOrganization,
    status: entity.status || "Active",
  };
}

export class RepresentativeApiRepository implements IRepresentativeRepository {
  private readonly basePath = "/representative";

  async findAll(): Promise<Representative[]> {
    const response = await api.get<RepresentativeDto[]>(this.basePath);
    return response.data.map(mapDtoToRepresentative);
  }

  async findById(citizenId: number): Promise<Representative> {
    const response = await api.get<RepresentativeDto>(`${this.basePath}/${citizenId}`);
    return mapDtoToRepresentative(response.data);
  }

  async create(representative: Representative): Promise<Representative> {
    const response = await api.post<RepresentativeDto>(this.basePath, mapRepresentativeToDto(representative));
    return mapDtoToRepresentative(response.data);
  }

  async update(representative: Representative): Promise<Representative> {
    if (!representative.citizenId) throw new Error("Citizen ID is required for update");
    const response = await api.put<RepresentativeDto>(
      `${this.basePath}/${representative.citizenId}`,
      mapRepresentativeToDto(representative)
    );
    return mapDtoToRepresentative(response.data);
  }

  async delete(citizenId: number): Promise<void> {
    await api.delete(`${this.basePath}/${citizenId}`);
  }

  async deactivate(citizenId: number): Promise<void> {
    await api.patch(`${this.basePath}/deactivate/${citizenId}`);
  }

  async activate(citizenId: number): Promise<void> {
    await api.patch(`${this.basePath}/activate/${citizenId}`);
  }
}

