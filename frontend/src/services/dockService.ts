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
  allowedVesselTypesIds?: number[] | undefined;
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
  allowedVesselTypesIds?: number[] | undefined;
}
export function mapDockToDto(dto: DockDto): Dock {
  return {
    id: dto.id,
    name: dto.name,
    terminal: dto.location.terminal,
    berth: dto.location.berth,
    x: dto.location.x,
    y: dto.location.y,
    z: dto.location.z,
    length: dto.length,
    depth: dto.depth,
    maxDraft: dto.maxDraft,
    numberOfSTSCranes: dto.numberOfSTSCranes,
    allowedVesselTypesIds: dto.allowedVesselTypesIds,
  };
}

export const dockService = {
  getAll: async (): Promise<Dock[]> => {
    const response = await api.get<DockDto[]>("/dock");
    return response.data.map(mapDockToDto);
  },

  create: async (dock: Dock): Promise<Dock> => {
    const response = await api.post("/dock", dock);
    return response.data;
  },

  update: async (dock: Dock): Promise<Dock> => {
    if (!dock.id) throw new Error("Dock ID is required for update");
    const response = await api.put(`/dock/${dock.id}`,  dock);
    return response.data;
  },
};