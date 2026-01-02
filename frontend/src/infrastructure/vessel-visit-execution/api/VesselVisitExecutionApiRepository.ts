import {
    IVesselVisitExecutionRepository,
    VveQueryParams,
} from '@/domain/vessel-visit-execution/repositories/IVesselVisitExecutionRepository';
import {
    VesselVisitExecution,
    CreateVveData,
    UpdateVveData,
    AvailableVvn,
} from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';
import {
    createVesselVisitExecution,
    getVesselVisitExecutions,
    getVesselVisitExecutionById,
    updateVesselVisitExecution,
    deleteVesselVisitExecution,
    getAvailableVvns,
} from '@/infrastructure/oem/VesselVisitExecutionApi';

/**
 * API-based repository implementation for VVE
 */
export class VesselVisitExecutionApiRepository
    implements IVesselVisitExecutionRepository {
    async getAll(params?: VveQueryParams): Promise<VesselVisitExecution[]> {
        return getVesselVisitExecutions(params);
    }

    async getById(id: string): Promise<VesselVisitExecution> {
        return getVesselVisitExecutionById(id);
    }

    async create(data: CreateVveData): Promise<VesselVisitExecution> {
        return createVesselVisitExecution(data);
    }

    async update(id: string, data: UpdateVveData): Promise<VesselVisitExecution> {
        return updateVesselVisitExecution(id, data);
    }

    async delete(id: string): Promise<void> {
        return deleteVesselVisitExecution(id);
    }

    async getAvailableVvns(): Promise<AvailableVvn[]> {
        return getAvailableVvns();
    }
}
