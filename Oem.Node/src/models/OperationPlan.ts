import { Schema, model, type InferSchemaType } from 'mongoose';
import { v4 as uuid } from 'uuid';

const AssignedResourceSchema = new Schema({
  id: { type: String, default: uuid },
  operationTaskId: { type: String, required: true },
  resourceId: { type: String, required: true },
  resourceType: { type: String, required: true },
  startWindow: { type: Date, required: true },
  endWindow: { type: Date, required: true },
  metadata: { type: String, default: '' }
}, { _id: false });

const OperationTaskSchema = new Schema({
  id: { type: String, default: uuid },
  operationPlanId: { type: String, required: true },
  vvnId: { type: String, required: true },
  vesselExternalId: { type: String, required: true },
  sequenceNo: { type: Number, required: true },
  operationType: { type: String, required: true },
  location: { type: String, required: true },
  startWindow: { type: Date, required: true },
  endWindow: { type: Date, required: true },
  remarks: { type: String, default: '' },
  resources: { type: [AssignedResourceSchema], default: [] }
}, { _id: false });

const ChangeLogEntrySchema = new Schema({
  id: { type: String, default: uuid },
  changedAt: { type: Date, default: () => new Date() },
  changedByUserId: { type: String, required: true },
  changedByEmail: { type: String, required: true },
  reason: { type: String, required: true },
  changes: { type: String, required: true },
  fieldChanges: { type: Schema.Types.Mixed, default: {} }
}, { _id: false });

const OperationPlanSchema = new Schema({
  id: { type: String, default: uuid, index: true },
  vvnId: { type: String, required: true },
  targetDate: { type: Date, required: true },
  algorithm: { type: String, required: true },
  status: { type: String, required: true, default: 'Draft' },
  createdAt: { type: Date, default: () => new Date() },
  createdByUserId: { type: String, required: true },
  createdByName: { type: String, required: true },
  lastModifiedAt: { type: Date, default: null },
  lastModifiedByUserId: { type: String, default: null },
  lastModifiedByEmail: { type: String, default: null },
  notes: { type: String, default: '' },
  tasks: { type: [OperationTaskSchema], default: [] },
  changeLog: { type: [ChangeLogEntrySchema], default: [] }
}, { timestamps: false });

OperationPlanSchema.index({ targetDate: 1, algorithm: 1 });
OperationPlanSchema.index({ 'tasks.vvnId': 1 });

export type AssignedResourceDoc = InferSchemaType<typeof AssignedResourceSchema>;
export type OperationTaskDoc = InferSchemaType<typeof OperationTaskSchema>;
export type ChangeLogEntryDoc = InferSchemaType<typeof ChangeLogEntrySchema>;
export type OperationPlanDoc = InferSchemaType<typeof OperationPlanSchema>;

export const OperationPlanModel = model('OperationPlan', OperationPlanSchema);
