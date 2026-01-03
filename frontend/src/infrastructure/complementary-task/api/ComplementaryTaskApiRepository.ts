import axios from 'axios';
import {
    IComplementaryTaskRepository
} from '../../../domain/complementary-task/repositories/IComplementaryTaskRepository';
import {
    ComplementaryTask,
    CreateComplementaryTaskData,
    UpdateComplementaryTaskData,
    ComplementaryTaskFilters
} from '../../../domain/complementary-task/entities/ComplementaryTask';
import { getOemApiBaseUrl } from '@/config/environment';

export class ComplementaryTaskApiRepository implements IComplementaryTaskRepository {
    private getBaseUrl(): string {
        const baseUrl = getOemApiBaseUrl().replace(/\/+$/, '');
        return baseUrl.endsWith('/api')
            ? `${baseUrl}/complementary-tasks`
            : `${baseUrl}/api/complementary-tasks`;
    }

    async getAll(filters?: ComplementaryTaskFilters): Promise<ComplementaryTask[]> {
        const params: any = {};
        if (filters?.vveId) params.vveId = filters.vveId;
        if (filters?.completionStatus) params.completionStatus = filters.completionStatus;
        if (filters?.fromDate) params.fromDate = filters.fromDate;
        if (filters?.toDate) params.toDate = filters.toDate;
        if (filters?.impactsOperations !== undefined) params.impactsOperations = filters.impactsOperations;
        if (filters?.vesselIdentifier) params.vesselIdentifier = filters.vesselIdentifier;

        const response = await axios.get(this.getBaseUrl(), { params });
        return response.data.map((task: any) => ({
            ...task,
            startTime: new Date(task.startTime),
            endTime: task.endTime ? new Date(task.endTime) : undefined,
            createdAt: new Date(task.createdAt),
            updatedAt: new Date(task.updatedAt)
        }));
    }

    async getById(id: string): Promise<ComplementaryTask> {
        const response = await axios.get(`${this.getBaseUrl()}/${id}`);
        const task = response.data;
        return {
            ...task,
            startTime: new Date(task.startTime),
            endTime: task.endTime ? new Date(task.endTime) : undefined,
            createdAt: new Date(task.createdAt),
            updatedAt: new Date(task.updatedAt)
        };
    }

    async create(data: CreateComplementaryTaskData): Promise<ComplementaryTask> {
        const response = await axios.post(this.getBaseUrl(), data);
        const task = response.data;
        return {
            ...task,
            startTime: new Date(task.startTime),
            endTime: task.endTime ? new Date(task.endTime) : undefined,
            createdAt: new Date(task.createdAt),
            updatedAt: new Date(task.updatedAt)
        };
    }

    async update(id: string, data: UpdateComplementaryTaskData): Promise<ComplementaryTask> {
        const response = await axios.put(`${this.getBaseUrl()}/${id}`, data);
        const task = response.data;
        return {
            ...task,
            startTime: new Date(task.startTime),
            endTime: task.endTime ? new Date(task.endTime) : undefined,
            createdAt: new Date(task.createdAt),
            updatedAt: new Date(task.updatedAt)
        };
    }

    async delete(id: string): Promise<void> {
        await axios.delete(`${this.getBaseUrl()}/${id}`);
    }

    async getOngoingImpactingTasks(): Promise<ComplementaryTask[]> {
        const response = await axios.get(`${this.getBaseUrl()}/impacting/ongoing`);
        return response.data.map((task: any) => ({
            ...task,
            startTime: new Date(task.startTime),
            endTime: task.endTime ? new Date(task.endTime) : undefined,
            createdAt: new Date(task.createdAt),
            updatedAt: new Date(task.updatedAt)
        }));
    }
}

