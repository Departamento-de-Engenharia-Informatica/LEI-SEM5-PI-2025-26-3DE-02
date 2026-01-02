import { VesselVisitExecutionApiRepository } from '../api/VesselVisitExecutionApiRepository';
import { IVesselVisitExecutionRepository } from '@/domain/vessel-visit-execution/repositories/IVesselVisitExecutionRepository';

/**
 * DI container for VVE dependencies
 */
class VesselVisitExecutionContainer {
    private _repository: IVesselVisitExecutionRepository | null = null;

    get repository(): IVesselVisitExecutionRepository {
        if (!this._repository) {
            this._repository = new VesselVisitExecutionApiRepository();
        }
        return this._repository;
    }
}

export const vesselVisitExecutionContainer = new VesselVisitExecutionContainer();
