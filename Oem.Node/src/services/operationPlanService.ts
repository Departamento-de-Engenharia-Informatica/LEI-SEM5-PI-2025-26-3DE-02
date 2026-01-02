import axios from 'axios';
import createError from 'http-errors';
import { v4 as uuid } from 'uuid';
import { OperationPlanModel, type OperationPlanDoc, type OperationTaskDoc, type AssignedResourceDoc } from '../models/OperationPlan.js';
import { VvnMappingModel } from '../models/VvnMapping.js';
import { ResourceModel } from '../models/Resource.js';
import { parseDateOnly } from '../utils/date.js';
import { env } from '../config/env.js';

export type CreateOperationPlanRequest = {
  vvnId: string;
  targetDate: string; // YYYY-MM-DD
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
};

export type OperationPlanQuery = {
  targetDate?: string;
  vvnId?: string;
  status?: string;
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

  // Try to reuse an existing draft plan for the same day+algorithm+user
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
  return OperationPlanModel.findOne({ id }).lean();
}

export async function queryOperationPlans(query: OperationPlanQuery): Promise<any[]> {
  const filter: Record<string, unknown> = {};
  if (query.targetDate) {
    const date = parseDateOnly(query.targetDate);
    const next = new Date(date);
    next.setUTCDate(date.getUTCDate() + 1);
    filter.targetDate = { $gte: date, $lt: next };
  }
  if (query.vvnId) filter.vvnId = query.vvnId;
  if (query.status) filter.status = query.status;
  return OperationPlanModel.find(filter).lean();
}

export async function updateOperationPlan(id: string, payload: UpdateOperationPlanRequest): Promise<any | null> {
  const plan = await OperationPlanModel.findOne({ id });
  if (!plan) return null;

  if (payload.notes !== undefined) plan.notes = payload.notes;
  if (payload.status) plan.status = payload.status;

  if (payload.tasks && payload.tasks.length) {
    const tasks: OperationTaskDoc[] = payload.tasks.map((t, idx) => {
      const base = t as CreateOperationTaskRequest;
      return mapTask({ ...base, sequenceNo: base.sequenceNo ?? idx + 1 }, plan.id);
    });
    plan.tasks = tasks as any;
  }

  await plan.save();
  return plan.toObject();
}

export async function deleteOperationPlan(id: string): Promise<boolean> {
  const res = await OperationPlanModel.deleteOne({ id });
  return res.deletedCount === 1;
}

export type GenerateOperationPlansRequest = {
  targetDate: string; // YYYY-MM-DD
  algorithm?: string;
  previewOnly?: boolean;
  requestedByUserId: string;
  requestedByName: string;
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
  const path = algorithm === 'heuristic'
    ? '/schedule/heuristic'
    : algorithm === 'optimal'
      ? '/schedule/optimal'
      : algorithm === 'genetic'
        ? '/schedule/genetic'
        : '/schedule/auto';

  const client = axios.create({ baseURL: env.schedulingBaseUrl.replace(/\/+$/, '') });
  const response = await client.post<ScheduleResponse>(path, { date: payload.targetDate });
  const schedule = response.data;
  const selectedAlgorithm = schedule.selectedAlgorithm ?? algorithm;

  const groups = new Map<string, OperationTaskDoc[]>();
  schedule.result.forEach((op, idx) => {
    const key = (op.vesselId ?? '').trim().toUpperCase();
    const planId = groups.get(key)?.[0]?.operationPlanId ?? uuid();
    const vvnId = uuid(); // placeholder mapping; will be resolved if mappings exist
    const task = mapScheduledOperation(op, planId, vvnId, idx + 1);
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

  return plans;
}

export async function resolveVvn(externalVesselId: string): Promise<string> {
  const existing = await VvnMappingModel.findOne({ externalVesselId }).lean();
  if (existing) return String(existing.vvnId);
  const vvnId = uuid();
  await VvnMappingModel.create({ externalVesselId, vvnId });
  return vvnId;
}

export async function resolveResource(externalId: string, resourceType: string, metadata?: string): Promise<string> {
  const existing = await ResourceModel.findOne({ externalId, resourceType }).lean();
  if (existing) return String(existing.id);
  const created = await ResourceModel.create({ externalId, resourceType, metadata: metadata ?? '' });
  return String(created.id);
}
