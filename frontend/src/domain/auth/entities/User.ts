export type Role = 
    | "NoPermission"
    | "Administrator"
    | "PortAuthorityOfficer"
    | "ShippingAgent"
    | "LogisticsOperator";

import { PrivacyPolicyStatus } from "@/domain/privacy-policy/entities/PrivacyPolicy";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  lastAcknowledgedPrivacyPolicyVersion?: number | null;
  lastAcknowledgedPrivacyPolicyAt?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number; // seconds
  refreshTokenExpiresIn: number; // seconds
  user: User;
  privacyPolicy?: PrivacyPolicyStatus | null;
}

export interface TokenData {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number; // timestamp in ms
  refreshTokenExpiresAt: number; // timestamp in ms
}

export interface RefreshTokenRequest {
  refreshToken: string;
}
