export type Role = 
    | "Port Authority Officer"
    | "Shipping Agent Representative"
    | "Logistics Operator"
    | "Administrator"
    | "viewer";

export interface User {
  username: string;
  role: Role;
}