import mongoose, { Schema, Document } from 'mongoose';

export type CategoryType = 'SafetyAndSecurity' | 'Maintenance' | 'CleaningAndHousekeeping' | 'Other';

export interface ComplementaryTaskCategoryDoc extends Document {
    id: string; // UUID
    code: string; // Unique code, e.g., "CTC001"
    name: string; // e.g., "Security Check", "Hull Maintenance"
    description: string; // Brief description of the task type or context
    defaultDurationMinutes?: number; // Optional default duration
    expectedImpact?: string; // e.g., "typically 1h delay"
    categoryType: CategoryType;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const ComplementaryTaskCategorySchema: Schema = new Schema({
    id: { type: String, required: true, unique: true },
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    defaultDurationMinutes: { type: Number, default: null },
    expectedImpact: { type: String, default: null },
    categoryType: {
        type: String,
        enum: ['SafetyAndSecurity', 'Maintenance', 'CleaningAndHousekeeping', 'Other'],
        required: true
    },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Create indexes for efficient filtering
ComplementaryTaskCategorySchema.index({ code: 1 }, { unique: true });
ComplementaryTaskCategorySchema.index({ categoryType: 1 });
ComplementaryTaskCategorySchema.index({ isActive: 1 });
ComplementaryTaskCategorySchema.index({ name: 'text', description: 'text' });

export const ComplementaryTaskCategoryModel = mongoose.model<ComplementaryTaskCategoryDoc>(
    'ComplementaryTaskCategory',
    ComplementaryTaskCategorySchema
);

