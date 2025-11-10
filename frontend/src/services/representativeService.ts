import api from '@/services/api';

export interface RepresentativeDto {
  citizenId: number;
  name: string;
  nationality: string;
  email: { value: string; };
  phoneNumber: { value: string; };
  shippingAgentOrganizationId? : string;
  shippingAgentOrganization?: { id: string; name: string };
  status: string;
}

export interface Representative {
  citizenId: number;
  name: string;
  nationality: string;
  email: string;
  phoneNumber: string;
  shippingAgentOrganizationId?: string;
  shippingAgentOrganization?: { id: string; name: string };
  status?: string;
}

export function mapDtoToRepresentative(dto: RepresentativeDto): Representative {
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


export function mapRepresentativeToDto(entity: Representative): any {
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

export const representativeService = {
  getAll: async (): Promise<Representative[]> => {
    const response = await api.get<RepresentativeDto[]>("/representative");
    return response.data.map(mapDtoToRepresentative);
  },
  create: async (representative: Representative): Promise<Representative> => {
    const response = await api.post("/representative", mapRepresentativeToDto(representative));
    return response.data;
  },
  update: async (representative: Representative): Promise<Representative> => {
    const response = await api.put(`/representative/${representative.citizenId}`, mapRepresentativeToDto(representative));
    return response.data;
  },
  getByCitizenId: async (citizenId: number): Promise<Representative> => {
    const response = await api.get(`/representative/${citizenId}`);
    return response.data;
  },

  deactivateRepresentative: async (citizenId: number): Promise<Representative> => {
    const response = await api.patch(`/representative/deactivate/${citizenId}`);
    return response.data;
  },
  activateRepresentative: async (citizenId: number): Promise<Representative> => {
    const response = await api.patch(`/representative/activate/${citizenId}`);
    return response.data;
  }
};