import { Schema, model, type InferSchemaType } from 'mongoose';

/**
 * Counter schema for generating sequential VVE IDs
 */
const CounterSchema = new Schema({
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 }
});

export const CounterModel = model('Counter', CounterSchema);

/**
 * VVE Status enum
 */
export const VveStatus = {
    InProgress: 'InProgress',
    Completed: 'Completed',
    Cancelled: 'Cancelled'
} as const;

export type VveStatusType = typeof VveStatus[keyof typeof VveStatus];

/**
 * Update Log Entry for auditability
 */
const UpdateLogEntrySchema = new Schema({
    timestamp: { type: Date, required: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    field: { type: String, required: true },
    oldValue: { type: Schema.Types.Mixed },
    newValue: { type: Schema.Types.Mixed },
    note: { type: String, default: '' }
}, { _id: false });

/**
 * Vessel Visit Execution Schema
 * 
 * Records actual vessel arrivals at the port, referencing approved VVNs.
 */
const VesselVisitExecutionSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    vvnId: { type: Number, required: true, index: true },
    vesselIdentifier: { type: String, required: true, index: true },
    // Time tracking fields
    actualArrivalTime: { type: Date, required: true },
    berthingTime: { type: Date, default: null },        // When vessel berthed (US 4.1.8)
    unberthingTime: { type: Date, default: null },      // When vessel unberthed
    actualDepartureTime: { type: Date, default: null },
    // Cached VVN data for metrics calculation
    estimatedArrival: { type: Date, default: null },
    estimatedDeparture: { type: Date, default: null },
    assignedDockId: { type: Number, default: null },    // Planned dock from VVN
    // US 4.1.8: Actual execution data
    actualUsedDockId: { type: Number, default: null },  // Actual dock used during berthing
    dockDiscrepancyNote: { type: String, default: '' }, // Auto-generated note for dock differences
    // Audit trail
    updateLog: { type: [UpdateLogEntrySchema], default: [] },
    status: {
        type: String,
        required: true,
        enum: Object.values(VveStatus),
        default: VveStatus.InProgress
    },
    createdByUserId: { type: String, required: true },
    createdByName: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date() },
    notes: { type: String, default: '' }
}, { timestamps: false });

// Indexes for common queries
VesselVisitExecutionSchema.index({ status: 1 });
VesselVisitExecutionSchema.index({ createdAt: -1 });
VesselVisitExecutionSchema.index({ actualArrivalTime: -1 });


export type VesselVisitExecutionDoc = InferSchemaType<typeof VesselVisitExecutionSchema>;

export const VesselVisitExecutionModel = model('VesselVisitExecution', VesselVisitExecutionSchema);

/**
 * Generate the next VVE ID in sequence (VVE-0001, VVE-0002, etc.)
 */
export async function getNextVveId(): Promise<string> {
    const counter = await CounterModel.findByIdAndUpdate(
        'vve',
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
    );
    const seq = counter?.seq ?? 1;
    return `VVE-${seq.toString().padStart(4, '0')}`;
}
