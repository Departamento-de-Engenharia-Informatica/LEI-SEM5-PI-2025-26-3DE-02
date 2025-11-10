import { Representative } from '@/services/representativeService';
import api from '@/services/api';

export interface Address {
  city: string;
  street: string;
  country: string;
}

export interface OrganizationResponseDto {
  id: string;
  legalName: string;
  alternativeName: string;
  address: Address;
  taxNumber: string;
  representatives: Representative[];
}

export interface Organization {
  id: string;
  legalName: string;
  alternativeName: string;
  taxNumber: string;
  city: string;
  street: string;
  country: string;
  representativeId?: number;
  representatives?: Representative[];
}

export function mapDtoToOrganization(dto: OrganizationResponseDto): Organization {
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

export function mapOrganizationToCreateDto(org: Organization) {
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

export function mapOrganizationToUpdateDto(org: Organization) {
  return {
    legalName: org.legalName,
    alternativeName: org.alternativeName,
    taxNumber: org.taxNumber,
    city: org.city,
    street: org.street,
    country: org.country,
  };
}

export const organizationService = {
  getAll: async (): Promise<Organization[]> => {
    const response = await api.get<OrganizationResponseDto[]>('/organization');
    return response.data.map(mapDtoToOrganization);
  },
  create: async (organization: Organization): Promise<Organization> => {
      const response =
        await api.post("/organization", mapOrganizationToCreateDto(organization));
      return mapDtoToOrganization(response.data);
  },
  update: async (organization: Organization): Promise<Organization> => {
      const response =
        await api.put(`/organization/${organization.id}`, mapOrganizationToUpdateDto(organization));
      return mapDtoToOrganization(response.data);
  },
  addRepresentative: async (organization: Organization, representative : Representative): Promise<Organization> => {
    const response =
      await api.put<OrganizationResponseDto>(`/organization/add-representative/${organization.id}/${representative.citizenId}`);
    return mapDtoToOrganization(response.data);
  },
  removeRepresentative: async (organization: Organization, representative : Representative): Promise<Organization> => {
    const response =
      await api.put<OrganizationResponseDto>(`/organization/remove-representative/${organization.id}/${representative.citizenId}`);
    return mapDtoToOrganization(response.data);
  }
};