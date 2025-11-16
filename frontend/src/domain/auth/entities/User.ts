export type Role = 
    | "NoPermission"
    | "Administrator"
    | "PortAuthorityOfficer"
    | "ShippingAgent"
    | "LogisticsOperator";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number; // seconds
  refreshTokenExpiresIn: number; // seconds
  user: User;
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
