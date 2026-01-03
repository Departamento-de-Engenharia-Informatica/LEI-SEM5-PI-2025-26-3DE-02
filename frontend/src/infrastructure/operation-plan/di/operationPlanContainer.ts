import { IOperationPlanRepository } from '@/domain/operation-plan/repositories/IOperationPlanRepository';
import { OperationPlanApiRepository } from '../api/OperationPlanApiRepository';

/**
 * Dependency injection container for Operation Plan services
 */
class OperationPlanContainer {
    private _repository: IOperationPlanRepository | null = null;

    get repository(): IOperationPlanRepository {
        if (!this._repository) {
            this._repository = new OperationPlanApiRepository();
        }
        return this._repository;
    }
}

export const operationPlanContainer = new OperationPlanContainer();
