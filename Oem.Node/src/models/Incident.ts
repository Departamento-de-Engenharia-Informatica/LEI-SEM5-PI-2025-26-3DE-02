import mongoose, { Schema, Document } from 'mongoose';

export type IncidentSeverity = 'Minor' | 'Major' | 'Critical';
export type IncidentStatus = 'Active' | 'Resolved';
export type IncidentScope = 'Global' | 'Specific' | 'Upcoming';

export interface IncidentDoc extends Document {
    id: string; // UUID
    incidentTypeId: string; // Reference to generic type
    title: string;
    description: string;
    severity: IncidentSeverity;
    status: IncidentStatus;
    startTime: Date;
    endTime?: Date;
    durationMinutes?: number;
    createdByUserId: string;
    createdByName: string;
    createdAt: Date;
    affectedVVEs: string[]; // List of VVE IDs
    scope: IncidentScope;
}

const IncidentSchema: Schema = new Schema({
    id: { type: String, required: true, unique: true },
    incidentTypeId: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    severity: { type: String, enum: ['Minor', 'Major', 'Critical'], required: true },
    status: { type: String, enum: ['Active', 'Resolved'], default: 'Active' },
    startTime: { type: Date, required: true },
    endTime: { type: Date },
    durationMinutes: { type: Number },
    createdByUserId: { type: String, required: true },
    createdByName: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    affectedVVEs: { type: [String], default: [] },
    scope: { type: String, enum: ['Global', 'Specific', 'Upcoming'], default: 'Specific' }
});

// Create indexes for efficient filtering
IncidentSchema.index({ status: 1 });
IncidentSchema.index({ severity: 1 });
IncidentSchema.index({ startTime: -1 });

export const IncidentModel = mongoose.model<IncidentDoc>('Incident', IncidentSchema);
