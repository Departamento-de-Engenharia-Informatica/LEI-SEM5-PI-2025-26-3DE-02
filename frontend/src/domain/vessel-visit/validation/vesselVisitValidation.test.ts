import { describe, it, expect } from 'vitest';
import {
    crewMemberSchema,
    containerSchema,
    cargoManifestSchema,
    vesselVisitValidationSchema,
    approveVesselVisitSchema,
    rejectVesselVisitSchema
} from './vesselVisitValidation';

describe('Vessel Visit Validation', () => {
    describe('crewMemberSchema', () => {
        it('should validate correct crew member', () => {
            const data = { name: 'John Doe', citizenID: '123456789', nationality: 'USA' };
            const result = crewMemberSchema.safeParse(data);
            expect(result.success).toBe(true);
        });

        it('should fail if name is too short', () => {
            const data = { name: 'J', citizenID: '123456789', nationality: 'USA' };
            const result = crewMemberSchema.safeParse(data);
            expect(result.success).toBe(false);
        });
    });

    describe('containerSchema', () => {
        it('should validate correct container', () => {
            const data = {
                containerID: 'MSKU3881445',
                cargoDescription: 'Electronics',
                cargoType: 'Electronics',
                bay: 1,
                row: 1,
                tier: 1
            };
            const result = containerSchema.safeParse(data);
            expect(result.success).toBe(true);
        });

        it('should fail if container ID format is invalid', () => {
            const data = {
                containerID: 'INVALID',
                cargoDescription: 'Electronics',
                cargoType: 'Electronics',
                bay: 1,
                row: 1,
                tier: 1
            };
            const result = containerSchema.safeParse(data);
            expect(result.success).toBe(false);
        });
    });

    describe('vesselVisitValidationSchema', () => {
        it('should validate correct vessel visit', () => {
            const data = {
                imoNumber: 'IMO 1234567',
                estimatedArrival: '2023-01-01T10:00:00Z',
                estimatedDeparture: '2023-01-02T10:00:00Z',
                crewMembers: [],
                cargoManifests: []
            };
            const result = vesselVisitValidationSchema.safeParse(data);
            expect(result.success).toBe(true);
        });

        it('should fail if departure is before arrival', () => {
            const data = {
                imoNumber: 'IMO 1234567',
                estimatedArrival: '2023-01-02T10:00:00Z',
                estimatedDeparture: '2023-01-01T10:00:00Z',
                crewMembers: [],
                cargoManifests: []
            };
            const result = vesselVisitValidationSchema.safeParse(data);
            expect(result.success).toBe(false);
        });

        it('should fail if IMO number format is invalid', () => {
            const data = {
                imoNumber: 'INVALID',
                estimatedArrival: '2023-01-01T10:00:00Z',
                estimatedDeparture: '2023-01-02T10:00:00Z',
                crewMembers: [],
                cargoManifests: []
            };
            const result = vesselVisitValidationSchema.safeParse(data);
            expect(result.success).toBe(false);
        });
    });

    describe('approveVesselVisitSchema', () => {
        it('should validate correct approval data', () => {
            const data = { dockId: 1 };
            const result = approveVesselVisitSchema.safeParse(data);
            expect(result.success).toBe(true);
        });

        it('should fail if dockId is missing', () => {
            const data = {};
            const result = approveVesselVisitSchema.safeParse(data);
            expect(result.success).toBe(false);
        });
    });

    describe('rejectVesselVisitSchema', () => {
        it('should validate correct rejection data', () => {
            const data = { rejectionReason: 'Invalid documentation provided' };
            const result = rejectVesselVisitSchema.safeParse(data);
            expect(result.success).toBe(true);
        });

        it('should fail if rejection reason is too short', () => {
            const data = { rejectionReason: 'Short' };
            const result = rejectVesselVisitSchema.safeParse(data);
            expect(result.success).toBe(false);
        });
    });
});
