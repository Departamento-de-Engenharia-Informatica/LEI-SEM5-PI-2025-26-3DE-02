export type Role = 
    | "NoPermission"
    | "Admin"
    | "PortAuthorityOfficer"
    | "ShippingAgent"
    | "LogisticsOperator";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}