import {
    IncidentType,
    CreateIncidentTypeData,
    UpdateIncidentTypeData,
    IncidentSeverity
} from '../entities/IncidentType';

export interface IncidentTypeQuery {
    parentId?: string | null;
    isActive?: boolean;
    search?: string;
    severity?: IncidentSeverity;
}

export interface IIncidentTypeRepository {
    getAll(): Promise<IncidentType[]>;
    getById(id: string): Promise<IncidentType>;
    getByCode(code: string): Promise<IncidentType>;
    query(query: IncidentTypeQuery): Promise<IncidentType[]>;
    create(data: CreateIncidentTypeData): Promise<IncidentType>;
    update(id: string, data: UpdateIncidentTypeData): Promise<IncidentType>;
    delete(id: string): Promise<void>;
    getNextCode(): Promise<string>;
    getChildren(parentId: string): Promise<IncidentType[]>;
    getHierarchy(): Promise<IncidentType[]>;
}

