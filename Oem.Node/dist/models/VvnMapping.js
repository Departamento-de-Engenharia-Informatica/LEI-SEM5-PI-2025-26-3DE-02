import { Schema, model } from 'mongoose';
import { v4 as uuid } from 'uuid';
const VvnMappingSchema = new Schema({
    id: { type: String, default: uuid },
    externalVesselId: { type: String, required: true, index: true },
    vvnId: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date() }
});
export const VvnMappingModel = model('VvnMapping', VvnMappingSchema);
