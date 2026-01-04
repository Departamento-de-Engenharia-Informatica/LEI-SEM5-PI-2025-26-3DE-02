import api from '@/infrastructure/api';

export interface DataRequestDto {
    id: string;
    type: string;
    status: string;
    requestedAt: string;
    completedAt?: string;
    details: string;
}

export const DataRightsService = {
    downloadUserData: async () => {
        const response = await api.get('/datarights/me', { responseType: 'blob' });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'user_data.json');
        document.body.appendChild(link);
        link.click();
        link.remove();
    },

    requestRectification: async (details: string) => {
        const response = await api.post<DataRequestDto>('/datarights/rectify', { details });
        return response.data;
    },

    requestDeletion: async (details: string) => {
        const response = await api.post<DataRequestDto>('/datarights/delete', { details });
        return response.data;
    },

    getRequestHistory: async () => {
        const response = await api.get<DataRequestDto[]>('/datarights/history');
        return response.data;
    }
};
