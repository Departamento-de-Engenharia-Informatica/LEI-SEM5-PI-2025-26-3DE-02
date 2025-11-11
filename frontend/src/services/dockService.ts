import api from '@/services/api';

export interface Dock {
  id?: number;
  name: string;
  terminal: string;
  berth: string;
  x: number;
  y: number;
  z: number;
  length: number;
  depth: number;
  maxDraft: number;
  numberOfSTSCranes: number;
  allowedVesselTypeIds?: number[];
}

export interface DockDto {
  id: number;
  name: string;
  location: {
    terminal: string;
    berth: string;
    x: number;
    y: number;
    z: number;
  };
  length: number;
  depth: number;
  maxDraft: number;
  numberOfSTSCranes: number;
  allowedVesselTypeIds?: number[];
}

export const dockService = {
  getAll: async (): Promise<Dock[]> => {
    const response = await api.get("/dock");
    return response.data;
  },

  create: async (dock: Dock): Promise<Dock> => {
    const response = await api.post("/dock", dock);
    return response.data;
  },

  update: async (dock: Dock): Promise<Dock> => {
    if (!dock.id) throw new Error("Dock ID is required for update");
    const response = await api.put(`/dock/${dock.id}`, dock);
    return response.data;
  },
};