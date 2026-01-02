import { Schema, model } from 'mongoose';
import { v4 as uuid } from 'uuid';
const ResourceSchema = new Schema({
    id: { type: String, default: uuid },
    externalId: { type: String, required: true, index: true },
    resourceType: { type: String, required: true },
    metadata: { type: String, default: '' },
    createdAt: { type: Date, default: () => new Date() }
});
export const ResourceModel = model('Resource', ResourceSchema);
