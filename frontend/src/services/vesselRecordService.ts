import api from "@/services/api";

export interface VesselRecord {
    imoNumber: string;
    name: string;
    vesselOwner: string;
    vesselOperator: string;
    length: number;
    beam: number;
    draft: number;
    vesselTypeId: number;
    vesselType?: {id: number, name: string};
}

export const vesselRecordService = {
    getAll: async (): Promise<VesselRecord[]> => {
            const response = await api.get("/vessel-record");
            return response.data;
    },

    create: async (vesselRecord: VesselRecord): Promise<VesselRecord> => {
            const response = await api.post("/vessel-record", vesselRecord);
            return response.data;
    },
    update: async (vesselRecord: VesselRecord): Promise<VesselRecord> => {
            const response = await api.put(`/vessel-record/${vesselRecord.imoNumber}`, vesselRecord);
            return response.data;
    },
    getByImo: async (imoNumber: string): Promise<VesselRecord> => {
            const response = await api.get(`/vessel-record/${imoNumber}`);
            return response.data;
    },
};