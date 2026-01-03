import axios from 'axios';
import {
    IIncidentTypeRepository,
    IncidentTypeQuery
} from '../../../domain/incident-type/repositories/IIncidentTypeRepository';
import {
    IncidentType,
    CreateIncidentTypeData,
    UpdateIncidentTypeData
} from '../../../domain/incident-type/entities/IncidentType';
import { getOemApiBaseUrl } from '@/config/environment';

export class IncidentTypeApiRepository implements IIncidentTypeRepository {
    private getBaseUrl(): string {
        const baseUrl = getOemApiBaseUrl().replace(/\/+$/, '');
        return baseUrl.endsWith('/api')
            ? `${baseUrl}/incident-types`
            : `${baseUrl}/api/incident-types`;
    }

    async getAll(): Promise<IncidentType[]> {
        const response = await axios.get(this.getBaseUrl());
        return response.data;
    }

    async getById(id: string): Promise<IncidentType> {
        const response = await axios.get(`${this.getBaseUrl()}/${id}`);
        return response.data;
    }

    async getByCode(code: string): Promise<IncidentType> {
        const response = await axios.get(`${this.getBaseUrl()}/code/${code}`);
        return response.data;
    }

    async query(query: IncidentTypeQuery): Promise<IncidentType[]> {
        const params: any = {};
        if (query.parentId !== undefined) params.parentId = query.parentId;
        if (query.isActive !== undefined) params.isActive = query.isActive;
        if (query.search) params.search = query.search;
        if (query.severity) params.severity = query.severity;

        const response = await axios.get(this.getBaseUrl(), { params });
        return response.data;
    }

    async create(data: CreateIncidentTypeData): Promise<IncidentType> {
        const response = await axios.post(this.getBaseUrl(), data);
        return response.data;
    }

    async update(id: string, data: UpdateIncidentTypeData): Promise<IncidentType> {
        const response = await axios.put(`${this.getBaseUrl()}/${id}`, data);
        return response.data;
    }

    async delete(id: string): Promise<void> {
        await axios.delete(`${this.getBaseUrl()}/${id}`);
    }

    async getNextCode(): Promise<string> {
        const response = await axios.get(`${this.getBaseUrl()}/next-code`);
        return response.data.code;
    }

    async getChildren(parentId: string): Promise<IncidentType[]> {
        const response = await axios.get(`${this.getBaseUrl()}/${parentId}/children`);
        return response.data;
    }

    async getHierarchy(): Promise<IncidentType[]> {
        const response = await axios.get(`${this.getBaseUrl()}/hierarchy`);
        return response.data;
    }
}

