import { Incident, CreateIncidentData, UpdateIncidentData } from '../entities/Incident';

export interface IncidentQuery {
    status?: string;
    severity?: string;
    fromDate?: Date;
    toDate?: Date;
}

export interface IIncidentRepository {
    getIncidents(query: IncidentQuery): Promise<Incident[]>;
    getIncident(id: string): Promise<Incident>;
    createIncident(data: CreateIncidentData): Promise<Incident>;
    updateIncident(id: string, data: UpdateIncidentData): Promise<Incident>;
    deleteIncident(id: string): Promise<void>;
}
