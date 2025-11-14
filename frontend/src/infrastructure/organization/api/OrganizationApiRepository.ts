import api from "@/infrastructure/api";
import { IOrganizationRepository } from '@/domain/organization/repositories/IOrganizationRepository';
import { Organization } from '@/domain/organization/entities/Organization';
import { Representative } from '@/domain/representative/entities/Representative';

interface OrganizationResponseDto {
  id: string;
  legalName: string;
  alternativeName: string;
  address: {
    city: string;
    street: string;
    country: string;
  };
  taxNumber: string;
  representatives: Representative[];
}

function mapDtoToOrganization(dto: OrganizationResponseDto): Organization {
  return {
    id: dto.id || "",
    legalName: dto.legalName,
    alternativeName: dto.alternativeName,
    taxNumber: dto.taxNumber,
    city: dto.address?.city || "",
    street: dto.address?.street || "",
    country: dto.address?.country || "",
    representatives: dto.representatives || [],
  };
}

function mapOrganizationToCreateDto(org: Organization) {
  return {
    id: org.id,
    legalName: org.legalName,
    alternativeName: org.alternativeName,
    taxNumber: org.taxNumber,
    city: org.city,
    street: org.street,
    country: org.country,
    representativeId: org.representativeId,
  };
}

function mapOrganizationToUpdateDto(org: Organization) {
  return {
    legalName: org.legalName,
    alternativeName: org.alternativeName,
    taxNumber: org.taxNumber,
    city: org.city,
    street: org.street,
    country: org.country,
  };
}

export class OrganizationApiRepository implements IOrganizationRepository {
  private readonly basePath = "/organization";

  async findAll(): Promise<Organization[]> {
    const response = await api.get<OrganizationResponseDto[]>(this.basePath);
    return response.data.map(mapDtoToOrganization);
  }

  async findById(id: string): Promise<Organization> {
    const response = await api.get<OrganizationResponseDto>(`${this.basePath}/${id}`);
    return mapDtoToOrganization(response.data);
  }

  async create(organization: Organization): Promise<Organization> {
    const response = await api.post<OrganizationResponseDto>(
      this.basePath,
      mapOrganizationToCreateDto(organization)
    );
    return mapDtoToOrganization(response.data);
  }

  async update(organization: Organization): Promise<Organization> {
    if (!organization.id) throw new Error("Organization ID is required for update");
    const response = await api.put<OrganizationResponseDto>(
      `${this.basePath}/${organization.id}`,
      mapOrganizationToUpdateDto(organization)
    );
    return mapDtoToOrganization(response.data);
  }

  async delete(id: string): Promise<void> {
    await api.delete(`${this.basePath}/${id}`);
  }

  async addRepresentative(organizationId: string, representativeId: number): Promise<Organization> {
    const response = await api.put<OrganizationResponseDto>(
      `${this.basePath}/add-representative/${organizationId}/${representativeId}`
    );
    return mapDtoToOrganization(response.data);
  }

  async removeRepresentative(organizationId: string, representativeId: number): Promise<Organization> {
    const response = await api.put<OrganizationResponseDto>(
      `${this.basePath}/remove-representative/${organizationId}/${representativeId}`
    );
    return mapDtoToOrganization(response.data);
  }
}

