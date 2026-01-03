import { ComplementaryTaskApiRepository } from '../api/ComplementaryTaskApiRepository';
import { IComplementaryTaskRepository } from '@/domain/complementary-task/repositories/IComplementaryTaskRepository';

class ComplementaryTaskContainer {
    private static instance: ComplementaryTaskContainer;
    private _repository: IComplementaryTaskRepository;

    private constructor() {
        this._repository = new ComplementaryTaskApiRepository();
    }

    static getInstance(): ComplementaryTaskContainer {
        if (!ComplementaryTaskContainer.instance) {
            ComplementaryTaskContainer.instance = new ComplementaryTaskContainer();
        }
        return ComplementaryTaskContainer.instance;
    }

    get repository(): IComplementaryTaskRepository {
        return this._repository;
    }
}

export const complementaryTaskContainer = ComplementaryTaskContainer.getInstance();

