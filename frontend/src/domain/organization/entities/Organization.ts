import { Representative } from '@/domain/representative/entities/Representative';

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

export interface OrganizationAddress {
  city: string;
  street: string;
  country: string;
}

export interface OrganizationIdentifiers {
  id: string;
  legalName: string;
  alternativeName: string;
  taxNumber: string;
}

