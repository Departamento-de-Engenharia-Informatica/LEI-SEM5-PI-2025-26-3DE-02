import {
    ComplementaryTask,
    CreateComplementaryTaskData,
    UpdateComplementaryTaskData,
    ComplementaryTaskFilters
} from '../entities/ComplementaryTask';

export interface IComplementaryTaskRepository {
    getAll(filters?: ComplementaryTaskFilters): Promise<ComplementaryTask[]>;
    getById(id: string): Promise<ComplementaryTask>;
    create(data: CreateComplementaryTaskData): Promise<ComplementaryTask>;
    update(id: string, data: UpdateComplementaryTaskData): Promise<ComplementaryTask>;
    delete(id: string): Promise<void>;
    getOngoingImpactingTasks(): Promise<ComplementaryTask[]>;
}

