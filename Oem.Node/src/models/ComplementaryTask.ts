import mongoose, { Schema, Document } from 'mongoose';

export type TaskCompletionStatus = 'Ongoing' | 'Completed' | 'Cancelled';

export interface ComplementaryTaskDoc extends Document {
    id: string; // UUID
    categoryId: string; // Reference to ComplementaryTaskCategory
    vveId: string; // Reference to VesselVisitExecution
    responsibleTeam: string; // Team or service responsible for the task
    startTime: Date;
    endTime?: Date;
    completionStatus: TaskCompletionStatus;
    impactsOperations: boolean; // true if task suspends cargo operations, false if runs in parallel
    notes?: string;
    createdByUserId: string;
    createdByName: string;
    createdAt: Date;
    updatedAt: Date;
}

const ComplementaryTaskSchema: Schema = new Schema({
    id: { type: String, required: true, unique: true },
    categoryId: { type: String, required: true, index: true },
    vveId: { type: String, required: true, index: true },
    responsibleTeam: { type: String, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, default: null },
    completionStatus: {
        type: String,
        enum: ['Ongoing', 'Completed', 'Cancelled'],
        default: 'Ongoing'
    },
    impactsOperations: { type: Boolean, required: true, default: false },
    notes: { type: String, default: '' },
    createdByUserId: { type: String, required: true },
    createdByName: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Create indexes for efficient filtering
ComplementaryTaskSchema.index({ completionStatus: 1 });
ComplementaryTaskSchema.index({ startTime: -1 });
ComplementaryTaskSchema.index({ vveId: 1, completionStatus: 1 });
ComplementaryTaskSchema.index({ impactsOperations: 1, completionStatus: 1 });

// Automatically update the updatedAt timestamp on save
ComplementaryTaskSchema.pre('save', function(next) {
    this.updatedAt = new Date();
    next();
});

export const ComplementaryTaskModel = mongoose.model<ComplementaryTaskDoc>(
    'ComplementaryTask',
    ComplementaryTaskSchema
);

