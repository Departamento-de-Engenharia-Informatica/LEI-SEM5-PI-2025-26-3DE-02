import axios from 'axios';
import createError from 'http-errors';
import { v4 as uuid } from 'uuid';
import { OperationPlanModel, type OperationPlanDoc, type OperationTaskDoc, type AssignedResourceDoc, type ChangeLogEntryDoc } from '../models/OperationPlan.js';
import { parseDateOnly } from '../utils/date.js';
import { env } from '../config/env.js';

export type CreateOperationPlanRequest = {
  vvnId: string;
  targetDate: string;
  algorithm: string;
  notes?: string;
  createdByUserId: string;
  createdByName: string;
  tasks: CreateOperationTaskRequest[];
};

export type CreateOperationTaskRequest = {
  vvnId: string;
  vesselId: string;
  sequenceNo: number;
  operationType: string;
  location: string;
  startWindow: string;
  endWindow: string;
  remarks?: string;
  resources: CreateAssignedResourceRequest[];
};

export type CreateAssignedResourceRequest = {
  resourceId: string;
  resourceType: string;
  startWindow: string;
  endWindow: string;
  metadata?: string;
};

export type UpdateOperationPlanRequest = {
  notes?: string;
  status?: string;
  tasks?: Array<Partial<CreateOperationTaskRequest>>;
  changeReason: string;
  updatedByUserId: string;
  updatedByEmail: string;
};

export type UpdateOperationTaskRequest = {
  taskId: string;
  startWindow?: string;
  endWindow?: string;
  location?: string;
  operationType?: string;
  remarks?: string;
  resources?: CreateAssignedResourceRequest[];
  changeReason: string;
  updatedByUserId: string;
  updatedByEmail: string;
};

export type ResourceConflict = {
  resourceId: string;
  resourceType: string;
  conflictingPlanId: string;
  conflictingTaskId: string;
  overlapStart: string;
  overlapEnd: string;
  message: string;
};

export type OperationPlanQuery = {
  targetDate?: string;
  startDate?: string;
  endDate?: string;
  vvnId?: string;
  vesselId?: string;
  status?: string;
  sortBy?: 'targetDate' | 'createdAt' | 'status' | 'algorithm';
  sortOrder?: 'asc' | 'desc';
};

function mapTask(req: CreateOperationTaskRequest, planId: string): OperationTaskDoc {
  const taskId = uuid();
  const resources: AssignedResourceDoc[] = req.resources.map(r => ({
    id: uuid(),
    operationTaskId: taskId,
    resourceId: r.resourceId,
    resourceType: r.resourceType,
    startWindow: new Date(r.startWindow),
    endWindow: new Date(r.endWindow),
    metadata: r.metadata ?? ''
  }));

  return {
    id: taskId,
    operationPlanId: planId,
    vvnId: req.vvnId,
    vesselExternalId: req.vesselId,
    sequenceNo: req.sequenceNo,
    operationType: req.operationType,
    location: req.location,
    startWindow: new Date(req.startWindow),
    endWindow: new Date(req.endWindow),
    remarks: req.remarks ?? '',
    resources
  } as OperationTaskDoc;
}

export async function createOperationPlan(payload: CreateOperationPlanRequest): Promise<any> {
  const targetDate = parseDateOnly(payload.targetDate);

  const nextDay = new Date(targetDate);
  nextDay.setUTCDate(targetDate.getUTCDate() + 1);

  const existing = await OperationPlanModel.findOne({
    targetDate: { $gte: targetDate, $lt: nextDay },
    algorithm: payload.algorithm,
    createdByUserId: payload.createdByUserId,
    status: 'Draft'
  });

  if (existing) {
    const sequenceOffset = existing.tasks?.length ?? 0;
    const newTasks = payload.tasks.map((t, idx) => mapTask({ ...t, sequenceNo: t.sequenceNo ?? sequenceOffset + idx + 1 }, existing.id));
    existing.tasks = [...existing.tasks, ...newTasks] as any;
    if (payload.notes) {
      existing.notes = payload.notes;
    }
    await existing.save();
    return existing.toObject();
  }

  const planId = uuid();
  const tasks = payload.tasks.map((t, idx) => mapTask({ ...t, sequenceNo: t.sequenceNo ?? idx + 1 }, planId));

  const doc = await OperationPlanModel.create({
    id: planId,
    vvnId: payload.vvnId,
    targetDate,
    algorithm: payload.algorithm,
    status: 'Draft',
    createdByUserId: payload.createdByUserId,
    createdByName: payload.createdByName,
    notes: payload.notes ?? '',
    tasks
  });

  return doc.toObject();
}

export async function getOperationPlan(id: string): Promise<any | null> {
  const plan = await OperationPlanModel.findOne({ id }).lean();
  if (plan && plan.tasks) {
    plan.tasks.sort((a, b) => new Date(a.startWindow).getTime() - new Date(b.startWindow).getTime());
  }
  return plan;
}

export async function queryOperationPlans(query: OperationPlanQuery): Promise<any[]> {
  const filter: Record<string, unknown> = {};

  if (query.startDate && query.endDate) {
    const start = parseDateOnly(query.startDate);
    const end = parseDateOnly(query.endDate);
    end.setUTCDate(end.getUTCDate() + 1);
    filter.targetDate = { $gte: start, $lt: end };
  } else if (query.targetDate) {
    const date = parseDateOnly(query.targetDate);
    const next = new Date(date);
    next.setUTCDate(date.getUTCDate() + 1);
    filter.targetDate = { $gte: date, $lt: next };
  }

  if (query.vvnId) filter.vvnId = query.vvnId;
  if (query.status) filter.status = query.status;

  if (query.vesselId) {
    filter['tasks.vesselExternalId'] = { $regex: query.vesselId, $options: 'i' };
  }

  let dbQuery = OperationPlanModel.find(filter);

  if (query.sortBy) {
    const sortOrder = query.sortOrder === 'desc' ? -1 : 1;
    dbQuery = dbQuery.sort({ [query.sortBy]: sortOrder });
  } else {
    dbQuery = dbQuery.sort({ targetDate: -1 });
  }

  return dbQuery.lean();
}

export async function checkResourceConflicts(
  planId: string,
  targetDate: Date,
  resources: { resourceId: string; resourceType: string; startWindow: Date; endWindow: Date }[],
  excludeTaskId?: string
): Promise<ResourceConflict[]> {
  const conflicts: ResourceConflict[] = [];

  const nextDay = new Date(targetDate);
  nextDay.setUTCDate(targetDate.getUTCDate() + 1);

  const plansOnDate = await OperationPlanModel.find({
    targetDate: { $gte: targetDate, $lt: nextDay }
  }).lean();

  for (const resource of resources) {
    for (const otherPlan of plansOnDate) {

      if (otherPlan.id === planId && !excludeTaskId) {
        continue;
      }

      for (const task of otherPlan.tasks) {
        if (otherPlan.id === planId && excludeTaskId && task.id === excludeTaskId) {
          continue;
        }

        for (const otherRes of task.resources) {
          if (otherRes.resourceId === resource.resourceId) {
            const start1 = resource.startWindow.getTime();
            const end1 = resource.endWindow.getTime();
            const start2 = new Date(otherRes.startWindow).getTime();
            const end2 = new Date(otherRes.endWindow).getTime();

            if (start1 < end2 && start2 < end1) {
              conflicts.push({
                resourceId: resource.resourceId,
                resourceType: resource.resourceType,
                conflictingPlanId: otherPlan.id ?? '',
                conflictingTaskId: task.id ?? '',
                overlapStart: new Date(Math.max(start1, start2)).toISOString(),
                overlapEnd: new Date(Math.min(end1, end2)).toISOString(),
                message: `${resource.resourceType} "${resource.resourceId}" is already assigned to another task from ${new Date(start2).toLocaleTimeString()} to ${new Date(end2).toLocaleTimeString()}`
              });
            }
          }
        }
      }
    }
  }

  return conflicts;
}

async function getVesselVisit(vvnId: string): Promise<{ estimatedArrival: string; estimatedDeparture: string } | null> {
  try {
    const client = axios.create({ baseURL: env.backendApiUrl.replace(/\/+$/, '') });
    const response = await client.get(`/vessel-visits/${vvnId}`);
    return response.data;
  } catch (err) {
    return null;
  }
}

async function findVesselVisitByImo(imo: string, date: Date): Promise<{ estimatedArrival: string; estimatedDeparture: string } | null> {
  try {
    const client = axios.create({ baseURL: env.backendApiUrl.replace(/\/+$/, '') });
    const response = await client.get(`/vessel-visits`, { params: { imoNumber: imo } });
    const visits = response.data as any[];

    const target = new Date(date).getTime();
    return visits.find((v: any) => {
      const arr = new Date(v.estimatedArrival).getTime();
      const dep = new Date(v.estimatedDeparture).getTime();
      return (target >= arr && target <= dep) || (arr >= target && arr < target + 86400000);
    }) || null;
  } catch (err) {
    console.warn(`[OEM] Failed to lookup VVN by IMO ${imo}`, err);
    return null;
  }
}

export async function checkVVNConsistency(
  vvnId: string,
  vesselId: string,
  targetDate: Date,
  tasks: { taskId: string; startWindow: Date; endWindow: Date }[]
): Promise<ResourceConflict[]> {
  const conflicts: ResourceConflict[] = [];
  let vvn = await getVesselVisit(vvnId);

  if (!vvn && vesselId) {
    vvn = await findVesselVisitByImo(vesselId, targetDate);
  }

  if (!vvn) {
    return [];
  }

  const arrival = new Date(vvn.estimatedArrival).getTime();
  const departure = new Date(vvn.estimatedDeparture).getTime();

  for (const task of tasks) {
    const start = task.startWindow.getTime();
    const end = task.endWindow.getTime();

    if (start < arrival) {
      conflicts.push({
        resourceId: vvnId || vesselId,
        resourceType: 'VesselVisit',
        conflictingPlanId: '',
        conflictingTaskId: task.taskId,
        overlapStart: task.startWindow.toISOString(),
        overlapEnd: new Date(arrival).toISOString(),
        message: `Task starts before vessel arrival (${new Date(vvn.estimatedArrival).toLocaleString()})`
      });
    }

    if (end > departure) {
      conflicts.push({
        resourceId: vvnId || vesselId,
        resourceType: 'VesselVisit',
        conflictingPlanId: '',
        conflictingTaskId: task.taskId,
        overlapStart: new Date(departure).toISOString(),
        overlapEnd: task.endWindow.toISOString(),
        message: `Task ends after vessel departure (${new Date(vvn.estimatedDeparture).toLocaleString()})`
      });
    }
  }

  return conflicts;
}

export type UpdateOperationPlanResult = {
  plan: OperationPlanDoc | null;
  conflicts: ResourceConflict[];
};

export async function updateOperationPlan(id: string, payload: UpdateOperationPlanRequest): Promise<UpdateOperationPlanResult> {
  const plan = await OperationPlanModel.findOne({ id });
  if (!plan) return { plan: null, conflicts: [] };

  const changes: string[] = [];

  if (payload.notes !== undefined && payload.notes !== plan.notes) {
    changes.push(`Notes updated`);
    plan.notes = payload.notes;
  }
  if (payload.status && payload.status !== plan.status) {
    changes.push(`Status changed from "${plan.status}" to "${payload.status}"`);
    plan.status = payload.status;
  }

  if (payload.tasks && payload.tasks.length) {
    const allResources: { resourceId: string; resourceType: string; startWindow: Date; endWindow: Date }[] = [];
    const tasksForVVNCheck: { taskId: string; startWindow: Date; endWindow: Date }[] = [];

    const newTasks: OperationTaskDoc[] = payload.tasks.map((t, idx) => {
      const base = t as CreateOperationTaskRequest;
      const task = mapTask({ ...base, sequenceNo: base.sequenceNo ?? idx + 1 }, plan.id);

      task.resources.forEach(r => {
        allResources.push({
          resourceId: r.resourceId,
          resourceType: r.resourceType,
          startWindow: r.startWindow,
          endWindow: r.endWindow
        });
      });

      tasksForVVNCheck.push({
        taskId: task.id ?? '',
        startWindow: task.startWindow,
        endWindow: task.endWindow
      });

      return task;
    });

    const resourceConflicts = await checkResourceConflicts(plan.id, plan.targetDate, allResources);
    if (resourceConflicts.length > 0) {
      return { plan: null, conflicts: resourceConflicts };
    }

    const vesselId = newTasks[0]?.vesselExternalId || '';
    const vvnConflicts = await checkVVNConsistency(plan.vvnId, vesselId, plan.targetDate, tasksForVVNCheck);
    if (vvnConflicts.length > 0) {
      return { plan: null, conflicts: vvnConflicts };
    }

    changes.push(`Tasks updated (${newTasks.length} tasks)`);
    plan.tasks = newTasks as any;
  }

  if (changes.length > 0) {
    const logEntry: ChangeLogEntryDoc = {
      id: uuid(),
      changedAt: new Date(),
      changedByUserId: payload.updatedByUserId,
      changedByEmail: payload.updatedByEmail,
      reason: payload.changeReason,
      changes: changes.join('; '),
      fieldChanges: {}
    } as ChangeLogEntryDoc;

    plan.changeLog = [...(plan.changeLog || []), logEntry] as any;
    plan.lastModifiedByUserId = payload.updatedByUserId;
    plan.lastModifiedByEmail = payload.updatedByEmail;

    plan.markModified('tasks');
    plan.markModified('changeLog');
  }

  plan.tasks.sort((a, b) => new Date(a.startWindow).getTime() - new Date(b.startWindow).getTime());

  await plan.save();
  return { plan: plan.toObject(), conflicts: [] };
}

export async function updateOperationTask(
  planId: string,
  payload: UpdateOperationTaskRequest
): Promise<UpdateOperationPlanResult> {
  const plan = await OperationPlanModel.findOne({ id: planId });
  if (!plan) return { plan: null, conflicts: [] };

  const taskIndex = plan.tasks.findIndex(t => t.id === payload.taskId);
  if (taskIndex === -1) return { plan: null, conflicts: [] };

  const task = plan.tasks[taskIndex];
  const changes: string[] = [];

  if (payload.startWindow) {
    const newStart = new Date(payload.startWindow);
    if (newStart.getTime() !== task.startWindow.getTime()) {
      changes.push(`Start time changed from ${task.startWindow.toISOString()} to ${newStart.toISOString()}`);
      task.startWindow = newStart;
    }
  }
  if (payload.endWindow) {
    const newEnd = new Date(payload.endWindow);
    if (newEnd.getTime() !== task.endWindow.getTime()) {
      changes.push(`End time changed from ${task.endWindow.toISOString()} to ${newEnd.toISOString()}`);
      task.endWindow = newEnd;
    }
  }

  if (task.endWindow.getTime() < task.startWindow.getTime()) {
    return {
      plan: null,
      conflicts: [{
        resourceId: task.id ?? '',
        resourceType: 'OperationTask',
        conflictingPlanId: plan.id,
        conflictingTaskId: task.id ?? '',
        overlapStart: task.startWindow.toISOString(),
        overlapEnd: task.endWindow.toISOString(),
        message: 'End time cannot be before start time'
      }]
    };
  }

  if (payload.location !== undefined) {
    if (task.location !== payload.location) {
      changes.push(`Location changed from "${task.location}" to "${payload.location}"`);
      task.location = payload.location;

      const dockIndex = task.resources.findIndex(r => r.resourceType === 'Dock');
      if (dockIndex >= 0) {
        task.resources[dockIndex].resourceId = payload.location;
        task.resources[dockIndex].metadata = payload.location;
      } else {
        task.resources.push({
          id: uuid(),
          operationTaskId: task.id ?? '',
          resourceId: payload.location,
          resourceType: 'Dock',
          startWindow: task.startWindow,
          endWindow: task.endWindow,
          metadata: payload.location
        } as AssignedResourceDoc);
      }
    }
  }

  if (payload.operationType) {
    if (task.operationType !== payload.operationType) {
      changes.push(`Operation type changed from "${task.operationType}" to "${payload.operationType}"`);
      task.operationType = payload.operationType;
    }
  }
  if (payload.remarks !== undefined) {
    task.remarks = payload.remarks;
  }

  if (payload.resources) {
    const newResources: AssignedResourceDoc[] = payload.resources.map(r => ({
      id: uuid(),
      operationTaskId: task.id,
      resourceId: r.resourceId,
      resourceType: r.resourceType,
      startWindow: new Date(r.startWindow),
      endWindow: new Date(r.endWindow),
      metadata: r.metadata ?? ''
    } as AssignedResourceDoc));

    changes.push(`Resources updated (${newResources.length} resources)`);
    task.resources = newResources as any;
  }

  const currentResourcesToCheck = task.resources.map(r => ({
    resourceId: r.resourceId,
    resourceType: r.resourceType,
    startWindow: r.startWindow,
    endWindow: r.endWindow
  }));

  const resourceConflicts = await checkResourceConflicts(plan.id, plan.targetDate, currentResourcesToCheck, task.id);
  if (resourceConflicts.length > 0) {
    return { plan: null, conflicts: resourceConflicts };
  }

  const vvnConflicts = await checkVVNConsistency(plan.vvnId, task.vesselExternalId, plan.targetDate, [{
    taskId: task.id ?? '',
    startWindow: task.startWindow,
    endWindow: task.endWindow
  }]);

  if (vvnConflicts.length > 0) {
    return { plan: null, conflicts: vvnConflicts };
  }

  if (changes.length > 0) {
    const logEntry: ChangeLogEntryDoc = {
      id: uuid(),
      changedAt: new Date(),
      changedByUserId: payload.updatedByUserId,
      changedByEmail: payload.updatedByEmail,
      reason: payload.changeReason,
      changes: `Task #${task.sequenceNo}: ${changes.join('; ')}`,
      fieldChanges: {}
    } as ChangeLogEntryDoc;

    plan.changeLog = [...(plan.changeLog || []), logEntry] as any;
    plan.lastModifiedByUserId = payload.updatedByUserId;
    plan.lastModifiedByEmail = payload.updatedByEmail;

    plan.markModified('tasks');
    plan.markModified('changeLog');

    plan.tasks.sort((a, b) => new Date(a.startWindow).getTime() - new Date(b.startWindow).getTime());

    await plan.save();
  }

  return { plan: plan.toObject(), conflicts: [] };
}

export async function deleteOperationPlan(id: string): Promise<boolean> {
  const res = await OperationPlanModel.deleteOne({ id });
  return res.deletedCount === 1;
}


export type GenerateOperationPlansRequest = {
  targetDate: string;
  algorithm?: string;
  previewOnly?: boolean;
  requestedByUserId: string;
  requestedByName: string;
  authToken?: string; // Optional auth token to pass to backend API
};

export type ScheduleOperation = {
  vesselId?: string;
  crane?: string;
  staff: string[];
  storageArea?: string;
  dock?: string;
  start: string;
  end: string;
  warning?: string;
};

export type ScheduleResponse = {
  result: ScheduleOperation[];
  message?: string;
  selectionReason?: string;
  selectedAlgorithm?: string;
};

function mapScheduledOperation(op: ScheduleOperation, planId: string, vvnId: string, sequenceNo: number): OperationTaskDoc {
  const taskId = uuid();
  const resources: AssignedResourceDoc[] = [];
  const addResource = (resourceId: string | undefined, resourceType: string) => {
    if (!resourceId) return;
    resources.push({
      id: uuid(),
      operationTaskId: taskId,
      resourceId,
      resourceType,
      startWindow: new Date(op.start),
      endWindow: new Date(op.end),
      metadata: resourceId
    } as AssignedResourceDoc);
  };

  addResource(op.crane, 'Crane');
  op.staff.forEach(s => addResource(s, 'Staff'));
  addResource(op.storageArea, 'StorageArea');
  addResource(op.dock, 'Dock');

  return {
    id: taskId,
    operationPlanId: planId,
    vvnId,
    vesselExternalId: op.vesselId ?? '',
    sequenceNo,
    operationType: 'Loading/Unloading',
    location: op.dock ?? '',
    startWindow: new Date(op.start),
    endWindow: new Date(op.end),
    remarks: op.warning ? `Warning: ${op.warning}` : '',
    resources
  } as OperationTaskDoc;
}

export async function generateOperationPlans(payload: GenerateOperationPlansRequest): Promise<OperationPlanDoc[]> {
  const algorithm = (payload.algorithm ?? 'auto').toLowerCase();

  // Determine endpoint based on algorithm
  const path = algorithm === 'heuristic'
    ? '/schedule/heuristic'
    : algorithm === 'optimal'
      ? '/schedule/optimal'
      : algorithm === 'genetic'
        ? '/schedule/genetic'
        : '/schedule/auto';

  console.log(`[OEM] Calling Prolog scheduling service at ${env.schedulingBaseUrl}${path} for date ${payload.targetDate}`);

  // Call Prolog scheduling service
  let schedule: ScheduleResponse;
  try {
    const client = axios.create({ baseURL: env.schedulingBaseUrl.replace(/\/+$/, '') });
    const response = await client.post<ScheduleResponse>(path, { date: payload.targetDate });
    schedule = response.data;
    console.log(`[OEM] Prolog service returned ${schedule.result?.length ?? 0} operations`);
  } catch (err: any) {
    console.error(`[OEM] Failed to call Prolog scheduling service: ${err?.message}`);
    throw createError(503, `Scheduling service is not available: ${err?.message}. Please ensure the Prolog service is running on ${env.schedulingBaseUrl}`);
  }

  if (!schedule.result || schedule.result.length === 0) {
    console.warn(`[OEM] Prolog service returned no results for ${payload.targetDate}`);
    throw createError(400, `Scheduling service returned no operations for ${payload.targetDate}. This may be because there are no approved VVNs for this date.`);
  }

  const selectedAlgorithm = schedule.selectedAlgorithm ?? algorithm;

  // Fetch approved VVNs for this date to get real VVN IDs (passing auth token if available)
  const approvedVvns = await fetchApprovedVvnsForDate(payload.targetDate, payload.authToken);
  console.log(`[OEM] Found ${approvedVvns.length} approved VVNs for ${payload.targetDate}`);

  // Create a map of IMO -> VVN for quick lookup
  const vvnsByImo = new Map<string, VvnDto[]>();
  for (const vvn of approvedVvns) {
    const imoUpper = (vvn.imoNumber ?? '').toUpperCase();
    if (!vvnsByImo.has(imoUpper)) {
      vvnsByImo.set(imoUpper, []);
    }
    vvnsByImo.get(imoUpper)!.push(vvn);
  }

  // Track which VVN IDs have been assigned to plans
  const assignedVvnIds = new Set<number>();

  const groups = new Map<string, OperationTaskDoc[]>();
  schedule.result.forEach((op, idx) => {
    const key = (op.vesselId ?? '').trim().toUpperCase();
    const planId = groups.get(key)?.[0]?.operationPlanId ?? uuid();

    // Try to find a real VVN ID for this vessel
    let realVvnId: string = uuid(); // fallback to UUID if no matching VVN found
    const matchingVvns = vvnsByImo.get(key) ?? [];
    for (const vvn of matchingVvns) {
      if (!assignedVvnIds.has(vvn.id)) {
        realVvnId = String(vvn.id);
        assignedVvnIds.add(vvn.id);
        break;
      }
    }

    const task = mapScheduledOperation(op, planId, realVvnId, idx + 1);
    const arr = groups.get(key) ?? [];
    arr.push(task);
    groups.set(key, arr);
  });

  const plans: OperationPlanDoc[] = [];
  for (const [, tasks] of groups) {
    const planId = tasks[0].operationPlanId;
    const vvnId = tasks[0].vvnId;
    const plan: OperationPlanDoc = {
      id: planId,
      vvnId,
      targetDate: parseDateOnly(payload.targetDate),
      algorithm: selectedAlgorithm,
      status: 'Draft',
      createdAt: new Date(),
      createdByUserId: payload.requestedByUserId,
      createdByName: payload.requestedByName,
      notes: schedule.selectionReason ?? schedule.message ?? '',
      tasks
    } as OperationPlanDoc;

    plans.push(plan);

    if (!payload.previewOnly) {
      await OperationPlanModel.create(plan);
    }
  }

  console.log(`[OEM] Generated ${plans.length} operation plans`);
  return plans;
}

// =====================================================================
// US 4.1.5 - VVNs Without Operation Plan (Missing Plans)
// =====================================================================

/**
 * VVN DTO from Backend API
 */
export type VvnDto = {
  id: number;
  imoNumber: string;
  estimatedArrival: string;
  estimatedDeparture: string;
  status: string;
  operationalStatus?: string;
  assignedDockId?: number;
};

/**
 * VVN without an operation plan
 */
export type VvnWithoutPlan = VvnDto & {
  hasOperationPlan: false;
};

/**
 * Response for missing plans query
 */
export type MissingPlansResponse = {
  date: string;
  totalVvns: number;
  vvnsWithPlan: number;
  vvnsWithoutPlan: number;
  missingPlans: VvnWithoutPlan[];
};

/**
 * Request for regenerating operation plans
 */
export type RegenerateOperationPlansRequest = {
  targetDate: string;
  algorithm?: string;
  confirmOverwrite: boolean;
  requestedByUserId: string;
  requestedByName: string;
  authToken?: string; // Optional auth token to pass to backend API
};

/**
 * Response for regeneration
 */
export type RegenerateOperationPlansResponse = {
  success: boolean;
  regeneratedAt: string;
  regeneratedByUserId: string;
  regeneratedByName: string;
  algorithm: string;
  overwrittenPlanCount: number;
  newPlanCount: number;
  plans: OperationPlanDoc[];
};

/**
 * Fetch approved VVNs for a specific date from the backend API
 * @param targetDate - The date to fetch VVNs for
 * @param authToken - Optional authorization token to pass to backend API
 */
async function fetchApprovedVvnsForDate(targetDate: string, authToken?: string): Promise<VvnDto[]> {
  try {
    const date = parseDateOnly(targetDate);
    const nextDay = new Date(date);
    nextDay.setUTCDate(date.getUTCDate() + 1);

    const headers: Record<string, string> = {};
    if (authToken) {
      headers['Authorization'] = authToken;
    }

    const client = axios.create({
      baseURL: env.backendApiUrl.replace(/\/+$/, ''),
      headers
    });

    // Fetch VVNs by date range (the backend API doesn't support status + date range together)
    // We'll filter by Approved status locally
    const response = await client.get<VvnDto[]>('/vessel-visits', {
      params: {
        from: date.toISOString(),
        to: nextDay.toISOString()
      }
    });

    // Filter only Approved VVNs locally
    const approvedVvns = (response.data ?? []).filter(vvn =>
      vvn.status === 'Approved' || vvn.status === 'approved'
    );

    console.log(`[OEM] Fetched ${response.data?.length ?? 0} VVNs for ${targetDate}, ${approvedVvns.length} are Approved`);

    return approvedVvns;
  } catch (err: any) {
    console.warn('[OEM] Failed to fetch VVNs for date', targetDate, err?.message);
    return [];
  }
}

/**
 * Get VVNs that don't have an associated Operation Plan for a given date
 * US 4.1.5 - Acceptance Criteria: REST API endpoint returning VVNs without an associated Operation Plan
 */
export async function getVvnsWithoutOperationPlan(targetDate: string): Promise<MissingPlansResponse> {
  const date = parseDateOnly(targetDate);
  const nextDay = new Date(date);
  nextDay.setUTCDate(date.getUTCDate() + 1);

  // 1. Get all approved VVNs for the target date
  const approvedVvns = await fetchApprovedVvnsForDate(targetDate);
  console.log(`[OEM Missing Plans] Found ${approvedVvns.length} approved VVNs for ${targetDate}:`,
    approvedVvns.map(v => ({ id: v.id, imo: v.imoNumber, status: v.status })));

  // 2. Get all operation plans for the target date
  const existingPlans = await OperationPlanModel.find({
    targetDate: { $gte: date, $lt: nextDay }
  }).lean();
  console.log(`[OEM Missing Plans] Found ${existingPlans.length} existing plans for ${targetDate}`);

  // 3. Extract VVN IDs and vessel external IDs (IMO) that have plans
  // We check both vvnId and vesselExternalId since some plans may use IMO instead of VVN ID
  const vvnIdsWithPlan = new Set<string>();
  const vesselImoWithPlan = new Set<string>();

  for (const plan of existingPlans) {
    // Add top-level vvnId if present
    if (plan.vvnId) {
      vvnIdsWithPlan.add(String(plan.vvnId));
      console.log(`[OEM Missing Plans] Plan ${plan.id} has vvnId: ${plan.vvnId}`);
    }
    // Also add vvnIds and vesselExternalIds from tasks
    for (const task of plan.tasks ?? []) {
      if (task.vvnId) {
        vvnIdsWithPlan.add(String(task.vvnId));
        console.log(`[OEM Missing Plans] Task ${task.id} has vvnId: ${task.vvnId}`);
      }
      if (task.vesselExternalId) {
        const imoUpper = String(task.vesselExternalId).toUpperCase().trim();
        vesselImoWithPlan.add(imoUpper);
        console.log(`[OEM Missing Plans] Task ${task.id} has vesselExternalId (IMO): ${imoUpper}`);
      }
    }
  }

  console.log(`[OEM Missing Plans] VVN IDs with plans:`, Array.from(vvnIdsWithPlan));
  console.log(`[OEM Missing Plans] Vessel IMOs with plans:`, Array.from(vesselImoWithPlan));

  // 4. Filter VVNs that don't have a plan
  // A VVN is considered to have a plan if:
  //   - Its ID is associated with any operation plan, OR
  //   - Its IMO number is associated with any task in operation plans
  const vvnsWithoutPlan: VvnWithoutPlan[] = approvedVvns
    .filter(vvn => {
      const vvnIdStr = String(vvn.id);
      const vvnImoUpper = (vvn.imoNumber ?? '').toUpperCase().trim();

      const hasById = vvnIdsWithPlan.has(vvnIdStr);
      const hasByImo = vvnImoUpper && vesselImoWithPlan.has(vvnImoUpper);
      const hasPlan = hasById || hasByImo;

      console.log(`[OEM Missing Plans] VVN ${vvn.id} (IMO: ${vvn.imoNumber}): hasById=${hasById}, hasByImo=${hasByImo}, hasPlan=${hasPlan}`);
      return !hasPlan;
    })
    .map(vvn => ({
      ...vvn,
      hasOperationPlan: false as const
    }));

  console.log(`[OEM Missing Plans] Result: ${vvnsWithoutPlan.length} VVNs without plans`);

  return {
    date: targetDate,
    totalVvns: approvedVvns.length,
    vvnsWithPlan: approvedVvns.length - vvnsWithoutPlan.length,
    vvnsWithoutPlan: vvnsWithoutPlan.length,
    missingPlans: vvnsWithoutPlan
  };
}

/**
 * Get the count of existing operation plans for a date
 * Useful for showing warning before regeneration
 */
export async function getOperationPlanCountForDate(targetDate: string): Promise<number> {
  const date = parseDateOnly(targetDate);
  const nextDay = new Date(date);
  nextDay.setUTCDate(date.getUTCDate() + 1);

  return OperationPlanModel.countDocuments({
    targetDate: { $gte: date, $lt: nextDay }
  });
}

/**
 * Delete all operation plans for a specific date
 */
async function deleteOperationPlansForDate(targetDate: string): Promise<number> {
  const date = parseDateOnly(targetDate);
  const nextDay = new Date(date);
  nextDay.setUTCDate(date.getUTCDate() + 1);

  const result = await OperationPlanModel.deleteMany({
    targetDate: { $gte: date, $lt: nextDay }
  });

  return result.deletedCount ?? 0;
}

/**
 * Regenerate all operation plans for a specific date
 * US 4.1.5 - Acceptance Criteria:
 * - Operators can trigger regeneration of all Operation Plans for a day
 * - System records metadata: creation date, author, algorithm used
 * - Warning about overwriting existing plans
 */
export async function regenerateOperationPlans(
  payload: RegenerateOperationPlansRequest
): Promise<RegenerateOperationPlansResponse> {
  // Check if overwrite is confirmed
  if (!payload.confirmOverwrite) {
    throw createError(400, 'Overwrite confirmation required. Set confirmOverwrite to true to proceed.');
  }

  const regeneratedAt = new Date().toISOString();

  // 1. Count and delete existing plans FIRST
  const existingPlanCount = await getOperationPlanCountForDate(payload.targetDate);
  console.log(`[OEM] Regeneration: Found ${existingPlanCount} existing plans for ${payload.targetDate}`);

  const deletedCount = await deleteOperationPlansForDate(payload.targetDate);
  console.log(`[OEM] Regeneration: Deleted ${deletedCount} existing plans for ${payload.targetDate}`);

  // 2. Try to generate new plans
  let newPlans: OperationPlanDoc[] = [];
  let generationError: string | null = null;

  try {
    newPlans = await generateOperationPlans({
      targetDate: payload.targetDate,
      algorithm: payload.algorithm ?? 'auto',
      previewOnly: false, // Save directly
      requestedByUserId: payload.requestedByUserId,
      requestedByName: payload.requestedByName,
      authToken: payload.authToken
    });
    console.log(`[OEM] Regeneration: Generated ${newPlans.length} new plans`);
  } catch (err: any) {
    console.error('[OEM] Regeneration: Failed to generate new plans:', err?.message);
    generationError = err?.message || 'Unknown error';
    // Continue - we already deleted the old plans
  }

  // 3. Update new plans with regeneration metadata (if any were created)
  if (newPlans.length > 0) {
    const regenerationNote = `Regenerated on ${regeneratedAt} by ${payload.requestedByName}. Previous plan count: ${existingPlanCount}. Algorithm: ${payload.algorithm ?? 'auto'}.`;

    for (const plan of newPlans) {
      await OperationPlanModel.updateOne(
        { id: plan.id },
        {
          $set: {
            notes: plan.notes ? `${plan.notes}\n\n${regenerationNote}` : regenerationNote
          }
        }
      );
    }
  }

  // 4. Build response
  const result: RegenerateOperationPlansResponse = {
    success: true,
    regeneratedAt,
    regeneratedByUserId: payload.requestedByUserId,
    regeneratedByName: payload.requestedByName,
    algorithm: payload.algorithm ?? 'auto',
    overwrittenPlanCount: deletedCount,
    newPlanCount: newPlans.length,
    plans: newPlans
  };

  // Add warning if generation failed
  if (generationError) {
    (result as any).warning = `Deleted ${deletedCount} existing plan(s), but failed to generate new ones: ${generationError}. You can generate new plans from the Scheduling page.`;
  } else if (newPlans.length === 0 && deletedCount > 0) {
    (result as any).warning = `Deleted ${deletedCount} existing plan(s), but no new plans were generated. You can generate new plans from the Scheduling page.`;
  }

  return result;
}

