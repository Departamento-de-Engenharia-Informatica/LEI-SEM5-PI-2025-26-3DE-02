import axios from 'axios';
import { v4 as uuid } from 'uuid';
import { OperationPlanModel } from '../models/OperationPlan.js';
import { VvnMappingModel } from '../models/VvnMapping.js';
import { ResourceModel } from '../models/Resource.js';
import { parseDateOnly } from '../utils/date.js';
import { env } from '../config/env.js';
function mapTask(req, planId) {
    const taskId = uuid();
    const resources = req.resources.map(r => ({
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
    };
}
export async function createOperationPlan(payload) {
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
        existing.tasks = [...existing.tasks, ...newTasks];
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
export async function getOperationPlan(id) {
    return OperationPlanModel.findOne({ id }).lean();
}
export async function queryOperationPlans(query) {
    const filter = {};
    if (query.targetDate) {
        const date = parseDateOnly(query.targetDate);
        const next = new Date(date);
        next.setUTCDate(date.getUTCDate() + 1);
        filter.targetDate = { $gte: date, $lt: next };
    }
    if (query.vvnId)
        filter.vvnId = query.vvnId;
    if (query.status)
        filter.status = query.status;
    return OperationPlanModel.find(filter).lean();
}
export async function updateOperationPlan(id, payload) {
    const plan = await OperationPlanModel.findOne({ id });
    if (!plan)
        return null;
    if (payload.notes !== undefined)
        plan.notes = payload.notes;
    if (payload.status)
        plan.status = payload.status;
    if (payload.tasks && payload.tasks.length) {
        const tasks = payload.tasks.map((t, idx) => {
            const base = t;
            return mapTask({ ...base, sequenceNo: base.sequenceNo ?? idx + 1 }, plan.id);
        });
        plan.tasks = tasks;
    }
    await plan.save();
    return plan.toObject();
}
export async function deleteOperationPlan(id) {
    const res = await OperationPlanModel.deleteOne({ id });
    return res.deletedCount === 1;
}
function mapScheduledOperation(op, planId, vvnId, sequenceNo) {
    const taskId = uuid();
    const resources = [];
    const addResource = (resourceId, resourceType) => {
        if (!resourceId)
            return;
        resources.push({
            id: uuid(),
            operationTaskId: taskId,
            resourceId,
            resourceType,
            startWindow: new Date(op.start),
            endWindow: new Date(op.end),
            metadata: resourceId
        });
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
    };
}
export async function generateOperationPlans(payload) {
    const algorithm = (payload.algorithm ?? 'auto').toLowerCase();
    const path = algorithm === 'heuristic'
        ? '/schedule/heuristic'
        : algorithm === 'optimal'
            ? '/schedule/optimal'
            : algorithm === 'genetic'
                ? '/schedule/genetic'
                : '/schedule/auto';
    const client = axios.create({ baseURL: env.schedulingBaseUrl.replace(/\/+$/, '') });
    const response = await client.post(path, { date: payload.targetDate });
    const schedule = response.data;
    const selectedAlgorithm = schedule.selectedAlgorithm ?? algorithm;
    const groups = new Map();
    schedule.result.forEach((op, idx) => {
        const key = (op.vesselId ?? '').trim().toUpperCase();
        const planId = groups.get(key)?.[0]?.operationPlanId ?? uuid();
        const vvnId = uuid(); // placeholder mapping; will be resolved if mappings exist
        const task = mapScheduledOperation(op, planId, vvnId, idx + 1);
        const arr = groups.get(key) ?? [];
        arr.push(task);
        groups.set(key, arr);
    });
    const plans = [];
    for (const [, tasks] of groups) {
        const planId = tasks[0].operationPlanId;
        const vvnId = tasks[0].vvnId;
        const plan = {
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
        };
        plans.push(plan);
        if (!payload.previewOnly) {
            await OperationPlanModel.create(plan);
        }
    }
    return plans;
}
export async function resolveVvn(externalVesselId) {
    const existing = await VvnMappingModel.findOne({ externalVesselId }).lean();
    if (existing)
        return String(existing.vvnId);
    const vvnId = uuid();
    await VvnMappingModel.create({ externalVesselId, vvnId });
    return vvnId;
}
export async function resolveResource(externalId, resourceType, metadata) {
    const existing = await ResourceModel.findOne({ externalId, resourceType }).lean();
    if (existing)
        return String(existing.id);
    const created = await ResourceModel.create({ externalId, resourceType, metadata: metadata ?? '' });
    return String(created.id);
}
