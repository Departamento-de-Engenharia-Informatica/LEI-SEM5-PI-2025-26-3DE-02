import mongoose, { Schema, Document } from 'mongoose';

export type IncidentSeverity = 'Minor' | 'Major' | 'Critical';

export interface IncidentTypeDoc extends Document {
    id: string; // UUID
    code: string; // Unique code, e.g., "T-INC001"
    name: string; // e.g., "Fog", "Crane Malfunction"
    description: string; // Detailed description
    severity: IncidentSeverity; // Default severity for this type
    parentId?: string; // Reference to parent type for hierarchy
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const IncidentTypeSchema: Schema = new Schema({
    id: { type: String, required: true, unique: true },
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    severity: { type: String, enum: ['Minor', 'Major', 'Critical'], required: true },
    parentId: { type: String, default: null },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Create indexes for efficient filtering and hierarchy queries
IncidentTypeSchema.index({ parentId: 1 });
IncidentTypeSchema.index({ isActive: 1 });
IncidentTypeSchema.index({ name: 'text', description: 'text' });

export const IncidentTypeModel = mongoose.model<IncidentTypeDoc>(
    'IncidentType',
    IncidentTypeSchema
);

