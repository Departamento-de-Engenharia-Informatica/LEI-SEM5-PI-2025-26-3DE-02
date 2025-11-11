import api from "@/services/api";

export interface QualificationDto {
    id: { value: string };
    code: string;
    name: string;
    createdAt: string;
    updatedAt: string;
}

export interface Qualification {
    id: string;
    code: string;
    name: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateQualificationDto {
    code: string;
    name: string;
}

export interface UpdateQualificationDto {
    id: string;
    code: string;
    name: string;
}

export function mapQualificationDtoToQualification(dto: QualificationDto): Qualification {
    return {
        id: dto.id.value,
        code: dto.code,
        name: dto.name,
        createdAt: dto.createdAt,
        updatedAt: dto.updatedAt,
    };
}

export const qualificationService = {
    getAll: async (): Promise<Qualification[]> => {
        const response = await api.get<QualificationDto[]>("/Qualifications");
        return response.data.map(mapQualificationDtoToQualification);
    },

    create: async (qualification: CreateQualificationDto): Promise<QualificationDto> => {
        const response = await api.post("/Qualifications", qualification);
        return response.data;
    },
    update: async (qualification: UpdateQualificationDto): Promise<QualificationDto> => {
        const response = await api.put(`/Qualifications/${qualification.id}`, qualification);
        return response.data;
    }
};