export interface Representative {
  citizenId: number;
  name: string;
  nationality: string;
  email: string;
  phoneNumber: string;
  shippingAgentOrganizationId?: string;
  shippingAgentOrganization?: {
    id: string;
    name: string;
  };
  status?: string;
}

export interface RepresentativeContactInfo {
  email: string;
  phoneNumber: string;
}

export interface RepresentativeOrganizationInfo {
  shippingAgentOrganizationId?: string;
  shippingAgentOrganization?: {
    id: string;
    name: string;
  };
}

