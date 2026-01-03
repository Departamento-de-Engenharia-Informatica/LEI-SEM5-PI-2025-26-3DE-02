import axios from 'axios';
import { IIncidentRepository, IncidentQuery } from '../../../domain/incident/repositories/IIncidentRepository';
import { Incident, CreateIncidentData, UpdateIncidentData } from '../../../domain/incident/entities/Incident';
import { getOemApiBaseUrl } from '@/config/environment';

export class IncidentApiRepository implements IIncidentRepository {
    private getBaseUrl(): string {
        const baseUrl = getOemApiBaseUrl().replace(/\/+$/, '');
        return baseUrl.endsWith('/api') ? `${baseUrl}/incidents` : `${baseUrl}/api/incidents`;
    }

    async getIncidents(query: IncidentQuery): Promise<Incident[]> {
        const params: any = {};
        if (query.status) params.status = query.status;
        if (query.severity) params.severity = query.severity;
        if (query.fromDate) params.fromDate = query.fromDate.toISOString();
        if (query.toDate) params.toDate = query.toDate.toISOString();

        const response = await axios.get(this.getBaseUrl(), { params });
        return response.data;
    }

    async getIncident(id: string): Promise<Incident> {
        const response = await axios.get(`${this.getBaseUrl()}/${id}`);
        return response.data;
    }

    async createIncident(data: CreateIncidentData): Promise<Incident> {
        const response = await axios.post(this.getBaseUrl(), data);
        return response.data;
    }

    async updateIncident(id: string, data: UpdateIncidentData): Promise<Incident> {
        const response = await axios.put(`${this.getBaseUrl()}/${id}`, data);
        return response.data;
    }

    async deleteIncident(id: string): Promise<void> {
        await axios.delete(`${this.getBaseUrl()}/${id}`);
    }
}
