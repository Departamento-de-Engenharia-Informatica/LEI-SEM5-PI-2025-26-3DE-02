export type IncidentSeverity = 'Minor' | 'Major' | 'Critical';

export interface IncidentType {
    id: string;
    code: string;
    name: string;
    description: string;
    severity: IncidentSeverity;
    parentId?: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateIncidentTypeData {
    code: string;
    name: string;
    description: string;
    severity: IncidentSeverity;
    parentId?: string;
}

export interface UpdateIncidentTypeData {
    name?: string;
    description?: string;
    severity?: IncidentSeverity;
    parentId?: string | null;
    isActive?: boolean;
}

export const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
    Minor: 'Minor',
    Major: 'Major',
    Critical: 'Critical'
};

export const SEVERITY_OPTIONS: { value: IncidentSeverity; label: string }[] = [
    { value: 'Minor', label: 'Minor' },
    { value: 'Major', label: 'Major' },
    { value: 'Critical', label: 'Critical' }
];

export const SEVERITY_COLORS: Record<IncidentSeverity, string> = {
    Minor: 'blue',
    Major: 'yellow',
    Critical: 'red'
};

