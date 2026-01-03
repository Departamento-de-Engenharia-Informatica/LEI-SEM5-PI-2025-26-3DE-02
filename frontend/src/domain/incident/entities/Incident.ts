export type IncidentSeverity = 'Minor' | 'Major' | 'Critical';
export type IncidentStatus = 'Active' | 'Resolved';
export type IncidentScope = 'Global' | 'Specific' | 'Upcoming';

export interface Incident {
    id: string;
    incidentTypeId: string;
    title: string;
    description: string;
    severity: IncidentSeverity;
    status: IncidentStatus;
    startTime: Date;
    endTime?: Date;
    durationMinutes?: number;
    createdByUserId: string;
    createdByName: string;
    createdAt: Date;
    affectedVVEs: string[];
    scope: IncidentScope;
}

export interface CreateIncidentData {
    incidentTypeId: string;
    title: string;
    description: string;
    severity: IncidentSeverity;
    startTime: Date;
    affectedVVEs: string[];
    scope: IncidentScope;
    createdByUserId: string;
    createdByName: string;
}

export interface UpdateIncidentData {
    title?: string;
    description?: string;
    severity?: IncidentSeverity;
    affectedVVEs?: string[];
    scope?: IncidentScope;
    endTime?: Date;
    status?: IncidentStatus;
    incidentTypeId?: string;
}
