import axios from 'axios';
import {
    IComplementaryTaskCategoryRepository,
    ComplementaryTaskCategoryQuery
} from '../../../domain/complementary-task-category/repositories/IComplementaryTaskCategoryRepository';
import {
    ComplementaryTaskCategory,
    CreateComplementaryTaskCategoryData,
    UpdateComplementaryTaskCategoryData
} from '../../../domain/complementary-task-category/entities/ComplementaryTaskCategory';
import { getOemApiBaseUrl } from '@/config/environment';

export class ComplementaryTaskCategoryApiRepository implements IComplementaryTaskCategoryRepository {
    private getBaseUrl(): string {
        const baseUrl = getOemApiBaseUrl().replace(/\/+$/, '');
        return baseUrl.endsWith('/api')
            ? `${baseUrl}/complementary-task-categories`
            : `${baseUrl}/api/complementary-task-categories`;
    }

    async getAll(): Promise<ComplementaryTaskCategory[]> {
        const response = await axios.get(this.getBaseUrl());
        return response.data;
    }

    async getById(id: string): Promise<ComplementaryTaskCategory> {
        const response = await axios.get(`${this.getBaseUrl()}/${id}`);
        return response.data;
    }

    async getByCode(code: string): Promise<ComplementaryTaskCategory> {
        const response = await axios.get(`${this.getBaseUrl()}/code/${code}`);
        return response.data;
    }

    async query(query: ComplementaryTaskCategoryQuery): Promise<ComplementaryTaskCategory[]> {
        const params: any = {};
        if (query.categoryType) params.categoryType = query.categoryType;
        if (query.isActive !== undefined) params.isActive = query.isActive;
        if (query.search) params.search = query.search;

        const response = await axios.get(this.getBaseUrl(), { params });
        return response.data;
    }

    async create(data: CreateComplementaryTaskCategoryData): Promise<ComplementaryTaskCategory> {
        const response = await axios.post(this.getBaseUrl(), data);
        return response.data;
    }

    async update(id: string, data: UpdateComplementaryTaskCategoryData): Promise<ComplementaryTaskCategory> {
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
}

