import { describe, it, expect } from 'vitest';
import { resourceValidationSchema } from './resourceValidation';

describe('Resource Validation', () => {
    describe('resourceValidationSchema', () => {
        it('should validate correct Crane_Fixed', () => {
            const data = {
                code: 'C001',
                description: 'Fixed Crane 1',
                kind: 'Crane_Fixed',
                setupTimeMinutes: 60,
                containersPerHour: 20
            };
            const result = resourceValidationSchema.safeParse(data);
            expect(result.success).toBe(true);
        });

        it('should fail Crane_Fixed if containersPerHour is missing', () => {
            const data = {
                code: 'C001',
                description: 'Fixed Crane 1',
                kind: 'Crane_Fixed',
                setupTimeMinutes: 60
            };
            const result = resourceValidationSchema.safeParse(data);
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('Containers per hour is required for crane types');
            }
        });

        it('should validate correct Truck', () => {
            const data = {
                code: 'T001',
                description: 'Truck 1',
                kind: 'Truck',
                setupTimeMinutes: 10,
                containersPerTrip: 2,
                averageSpeedKmPerHour: 60
            };
            const result = resourceValidationSchema.safeParse(data);
            expect(result.success).toBe(true);
        });

        it('should fail Truck if containersPerTrip is missing', () => {
            const data = {
                code: 'T001',
                description: 'Truck 1',
                kind: 'Truck',
                setupTimeMinutes: 10,
                averageSpeedKmPerHour: 60
            };
            const result = resourceValidationSchema.safeParse(data);
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('Containers per trip is required for trucks');
            }
        });

        it('should fail Truck if averageSpeedKmPerHour is missing', () => {
            const data = {
                code: 'T001',
                description: 'Truck 1',
                kind: 'Truck',
                setupTimeMinutes: 10,
                containersPerTrip: 2
            };
            const result = resourceValidationSchema.safeParse(data);
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('Average speed is required for trucks');
            }
        });

        it('should validate correct Other resource', () => {
            const data = {
                code: 'O001',
                description: 'Other Resource',
                kind: 'Other',
                setupTimeMinutes: 30,
                capacityDescription: 'Standard capacity'
            };
            const result = resourceValidationSchema.safeParse(data);
            expect(result.success).toBe(true);
        });

        it('should fail Other resource if capacityDescription is missing', () => {
            const data = {
                code: 'O001',
                description: 'Other Resource',
                kind: 'Other',
                setupTimeMinutes: 30
            };
            const result = resourceValidationSchema.safeParse(data);
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('Capacity description is required for other resource types');
            }
        });

        it('should fail if code is invalid', () => {
            const data = {
                code: 'INVALID CODE', // Spaces not allowed
                description: 'Fixed Crane 1',
                kind: 'Crane_Fixed',
                setupTimeMinutes: 60,
                containersPerHour: 20
            };
            const result = resourceValidationSchema.safeParse(data);
            expect(result.success).toBe(false);
        });
    });
});
