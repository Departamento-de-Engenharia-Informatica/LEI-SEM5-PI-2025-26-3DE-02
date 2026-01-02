import { Schema, model, type InferSchemaType } from 'mongoose';
import { v4 as uuid } from 'uuid';

const ResourceSchema = new Schema({
  id: { type: String, default: uuid },
  externalId: { type: String, required: true, index: true },
  resourceType: { type: String, required: true },
  metadata: { type: String, default: '' },
  createdAt: { type: Date, default: () => new Date() }
});

export type ResourceDoc = InferSchemaType<typeof ResourceSchema>;
export const ResourceModel = model('Resource', ResourceSchema);
