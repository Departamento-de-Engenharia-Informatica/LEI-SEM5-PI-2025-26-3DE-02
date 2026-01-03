import { v4 as uuid } from 'uuid';
import { 
    ComplementaryTaskModel, 
    type ComplementaryTaskDoc, 
    type TaskCompletionStatus 
} from '../models/ComplementaryTask.js';
import { VesselVisitExecutionModel } from '../models/VesselVisitExecution.js';
import { ComplementaryTaskCategoryModel } from '../models/ComplementaryTaskCategory.js';

export type CreateComplementaryTaskRequest = {
    categoryId: string;
    vveId: string;
    responsibleTeam: string;
    startTime: string;
    endTime?: string;
    impactsOperations: boolean;
    notes?: string;
    createdByUserId: string;
    createdByName: string;
};

export type UpdateComplementaryTaskRequest = {
    responsibleTeam?: string;
    startTime?: string;
    endTime?: string;
    completionStatus?: TaskCompletionStatus;
    impactsOperations?: boolean;
    notes?: string;
};

export type ComplementaryTaskQuery = {
    vveId?: string;
    completionStatus?: TaskCompletionStatus;
    fromDate?: string;
    toDate?: string;
    impactsOperations?: boolean;
    vesselIdentifier?: string;
};

/**
 * Validate task dates and references
 */
async function validateTaskData(
    vveId: string,
    categoryId: string,
    startTime: Date,
    endTime?: Date
): Promise<void> {
    // Validate VVE exists
    const vve = await VesselVisitExecutionModel.findOne({ id: vveId });
    if (!vve) {
        throw new Error(`VVE with ID ${vveId} not found`);
    }

    // Validate category exists and is active
    const category = await ComplementaryTaskCategoryModel.findOne({ id: categoryId });
    if (!category) {
        throw new Error(`Category with ID ${categoryId} not found`);
    }
    if (!category.isActive) {
        throw new Error(`Category ${category.name} is not active`);
    }

    // Validate time window
    if (endTime && startTime > endTime) {
        throw new Error('End time cannot be before start time');
    }

    // Validate task times are within VVE timeframe
    if (vve.actualArrivalTime && startTime < vve.actualArrivalTime) {
        throw new Error(
            `Task start time (${startTime.toISOString()}) cannot be before VVE arrival (${vve.actualArrivalTime.toISOString()})`
        );
    }

    if (vve.actualDepartureTime && endTime && endTime > vve.actualDepartureTime) {
        throw new Error(
            `Task end time (${endTime.toISOString()}) cannot be after VVE departure (${vve.actualDepartureTime.toISOString()})`
        );
    }
}

/**
 * Create a new complementary task
 */
export async function createTask(payload: CreateComplementaryTaskRequest): Promise<ComplementaryTaskDoc> {
    const id = uuid();
    const startTime = new Date(payload.startTime);
    const endTime = payload.endTime ? new Date(payload.endTime) : undefined;

    await validateTaskData(payload.vveId, payload.categoryId, startTime, endTime);

    // Determine initial completion status
    let completionStatus: TaskCompletionStatus = 'Ongoing';
    if (endTime) {
        completionStatus = endTime <= new Date() ? 'Completed' : 'Ongoing';
    }

    const task = await ComplementaryTaskModel.create({
        id,
        categoryId: payload.categoryId,
        vveId: payload.vveId,
        responsibleTeam: payload.responsibleTeam,
        startTime,
        endTime,
        completionStatus,
        impactsOperations: payload.impactsOperations,
        notes: payload.notes || '',
        createdByUserId: payload.createdByUserId,
        createdByName: payload.createdByName,
        createdAt: new Date(),
        updatedAt: new Date()
    });

    return task.toObject();
}

/**
 * Update an existing complementary task
 */
export async function updateTask(
    id: string,
    payload: UpdateComplementaryTaskRequest
): Promise<ComplementaryTaskDoc | null> {
    const task = await ComplementaryTaskModel.findOne({ id });
    if (!task) return null;

    // Update fields
    if (payload.responsibleTeam !== undefined) {
        task.responsibleTeam = payload.responsibleTeam;
    }
    if (payload.startTime !== undefined) {
        task.startTime = new Date(payload.startTime);
    }
    if (payload.endTime !== undefined) {
        task.endTime = payload.endTime ? new Date(payload.endTime) : undefined;
    }
    if (payload.impactsOperations !== undefined) {
        task.impactsOperations = payload.impactsOperations;
    }
    if (payload.notes !== undefined) {
        task.notes = payload.notes;
    }

    // Handle completion status
    if (payload.completionStatus !== undefined) {
        task.completionStatus = payload.completionStatus;
    } else if (payload.endTime) {
        // Auto-update status if endTime is set
        const endTime = new Date(payload.endTime);
        task.completionStatus = endTime <= new Date() ? 'Completed' : 'Ongoing';
    }

    // Validate the updated data
    await validateTaskData(task.vveId, task.categoryId, task.startTime, task.endTime);

    task.updatedAt = new Date();
    await task.save();

    return task.toObject();
}

/**
 * Delete a complementary task
 */
export async function deleteTask(id: string): Promise<boolean> {
    const result = await ComplementaryTaskModel.deleteOne({ id });
    return result.deletedCount > 0;
}

/**
 * Get a single task by ID
 */
export async function getTaskById(id: string): Promise<ComplementaryTaskDoc | null> {
    const task = await ComplementaryTaskModel.findOne({ id });
    return task ? task.toObject() : null;
}

/**
 * Query tasks with filters
 */
export async function queryTasks(query: ComplementaryTaskQuery): Promise<ComplementaryTaskDoc[]> {
    const filter: any = {};

    if (query.vveId) {
        filter.vveId = query.vveId;
    }

    if (query.completionStatus) {
        filter.completionStatus = query.completionStatus;
    }

    if (query.impactsOperations !== undefined) {
        filter.impactsOperations = query.impactsOperations;
    }

    // Date range filtering on startTime
    if (query.fromDate || query.toDate) {
        filter.startTime = {};
        if (query.fromDate) {
            filter.startTime.$gte = new Date(query.fromDate);
        }
        if (query.toDate) {
            filter.startTime.$lte = new Date(query.toDate);
        }
    }

    let tasks = await ComplementaryTaskModel.find(filter).sort({ startTime: -1 });

    // If filtering by vessel identifier, we need to join with VVE
    if (query.vesselIdentifier) {
        const vves = await VesselVisitExecutionModel.find({
            vesselIdentifier: { $regex: query.vesselIdentifier, $options: 'i' }
        });
        const vveIds: string[] = vves.map(v => v.id as string);
        tasks = tasks.filter(t => vveIds.includes(t.vveId));
    }

    return tasks.map(t => t.toObject());
}

/**
 * Get all ongoing tasks that impact operations (for highlighting)
 */
export async function getOngoingImpactingTasks(): Promise<ComplementaryTaskDoc[]> {
    const tasks = await ComplementaryTaskModel.find({
        completionStatus: 'Ongoing',
        impactsOperations: true
    }).sort({ startTime: -1 });

    return tasks.map(t => t.toObject());
}

