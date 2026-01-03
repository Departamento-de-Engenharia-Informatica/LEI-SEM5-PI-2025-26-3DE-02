import {
    ComplementaryTaskCategory,
    CreateComplementaryTaskCategoryData,
    UpdateComplementaryTaskCategoryData,
    CategoryType
} from '../entities/ComplementaryTaskCategory';

export interface ComplementaryTaskCategoryQuery {
    categoryType?: CategoryType;
    isActive?: boolean;
    search?: string;
}

export interface IComplementaryTaskCategoryRepository {
    getAll(): Promise<ComplementaryTaskCategory[]>;
    getById(id: string): Promise<ComplementaryTaskCategory>;
    getByCode(code: string): Promise<ComplementaryTaskCategory>;
    query(query: ComplementaryTaskCategoryQuery): Promise<ComplementaryTaskCategory[]>;
    create(data: CreateComplementaryTaskCategoryData): Promise<ComplementaryTaskCategory>;
    update(id: string, data: UpdateComplementaryTaskCategoryData): Promise<ComplementaryTaskCategory>;
    delete(id: string): Promise<void>;
    getNextCode(): Promise<string>;
}

