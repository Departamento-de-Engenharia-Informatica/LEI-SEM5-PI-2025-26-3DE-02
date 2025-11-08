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

    create: async (vesselType: VesselType): Promise<VesselType> => {
            const response = await api.post("/vessel-type", vesselType);
            return response.data;
    },

    update: async (vesselType: VesselType): Promise<VesselType> => {
            if (!vesselType.id) throw new Error("Vessel Type ID is required for update");
            const response = await api.put(`/vessel-type/${vesselType.id}`, vesselType);
            return response.data;
    },

    getById: async (id: number): Promise<VesselType> => {
            const response = await api.get(`/vessel-type/${id}`);
            return response.data;
    },
};