import api from "@/services/api";

export interface VesselType {
    id?: number;
    name: string;
    description?: string;
    capacity: number;
    length: number;
    beam: number;
    draft: number;
    maxNumberOfRows: number;
    maxNumberOfBays: number;
    maxNumberOfTiers: number;
}

export const vesselTypeService = {
    getAll: async (): Promise<VesselType[]> => {
            const response = await api.get("/vessel-type");
            return response.data;
    },

    create: async (vessel: VesselType): Promise<VesselType> => {
            const response = await api.post("/vessel-type", vessel);
            return response.data;
    },

    update: async (vessel: VesselType): Promise<VesselType> => {
            if (!vessel.id) throw new Error("Vessel ID is required for update");
            const response = await api.put(`/vessel-type/${vessel.id}`, vessel);
            return response.data;
    },

    getById: async (id: number): Promise<VesselType> => {
            const response = await api.get(`/vessel-type/${id}`);
            return response.data;
    },
};