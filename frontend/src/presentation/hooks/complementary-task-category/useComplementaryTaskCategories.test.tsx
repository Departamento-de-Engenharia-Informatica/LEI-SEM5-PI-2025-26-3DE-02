/**
 * Hook Tests - US 4.1.14: useComplementaryTaskCategories
 * SUT = React Hook
 *
 * Tests the hook's data fetching, mutations, and state management
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
    useComplementaryTaskCategories,
    useComplementaryTaskCategory,
    useNextCategoryCode,
    useComplementaryTaskCategoryMutations
} from './useComplementaryTaskCategories';
import { ComplementaryTaskCategory, CategoryType } from '@/domain/complementary-task-category/entities/ComplementaryTaskCategory';

// Mock repository
const mockRepository = {
    getAll: vi.fn(),
    getById: vi.fn(),
    getByCode: vi.fn(),
    query: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    getNextCode: vi.fn()
};

vi.mock('@/infrastructure/complementary-task-category/di/complementaryTaskCategoryContainer', () => ({
    complementaryTaskCategoryRepository: mockRepository
}));

// Mock toast
const mockToast = vi.fn();
vi.mock('@/presentation/hooks/use-toast', () => ({
    useToast: () => ({ toast: mockToast })
}));

// Mock i18n
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string) => fallback || key
    })
}));

// Test data - US 4.1.14 examples
const mockCategories: ComplementaryTaskCategory[] = [
    {
        id: 'cat-1',
        code: 'CTC001',
        name: 'Onboard Security Check',
        description: 'Security inspection',
        categoryType: 'SafetyAndSecurity',
        defaultDurationMinutes: 60,
        expectedImpact: 'typically 1h delay',
        isActive: true,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01')
    },
    {
        id: 'cat-2',
        code: 'CTC002',
        name: 'Hull Repair',
        description: 'Hull maintenance',
        categoryType: 'Maintenance',
        defaultDurationMinutes: 480,
        isActive: true,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01')
    },
    {
        id: 'cat-3',
        code: 'CTC003',
        name: 'Deck Cleaning',
        description: 'Deck cleaning service',
        categoryType: 'CleaningAndHousekeeping',
        defaultDurationMinutes: 45,
        isActive: false,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01')
    }
];

const createWrapper = () => {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false }
        }
    });

    return ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
};

describe('useComplementaryTaskCategories Hook - US 4.1.14', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockRepository.query.mockResolvedValue(mockCategories);
    });

    /**
     * Query Hook Tests (US 4.1.14 - View Categories)
     */
    describe('useComplementaryTaskCategories - Query Categories', () => {
        it('should fetch all categories', async () => {
            const { result } = renderHook(() => useComplementaryTaskCategories(), {
                wrapper: createWrapper()
            });

            await waitFor(() => {
                expect(result.current.isSuccess).toBe(true);
            });

            expect(result.current.data).toEqual(mockCategories);
            expect(mockRepository.query).toHaveBeenCalledWith({});
        });

        it('should fetch categories with categoryType filter', async () => {
            const filteredCategories = mockCategories.filter(c => c.categoryType === 'SafetyAndSecurity');
            mockRepository.query.mockResolvedValue(filteredCategories);

            const { result } = renderHook(
                () => useComplementaryTaskCategories({ categoryType: 'SafetyAndSecurity' }),
                { wrapper: createWrapper() }
            );

            await waitFor(() => {
                expect(result.current.isSuccess).toBe(true);
            });

            expect(mockRepository.query).toHaveBeenCalledWith({ categoryType: 'SafetyAndSecurity' });
            expect(result.current.data?.length).toBe(1);
        });

        it('should fetch categories with isActive filter', async () => {
            const activeCategories = mockCategories.filter(c => c.isActive);
            mockRepository.query.mockResolvedValue(activeCategories);

            const { result } = renderHook(
                () => useComplementaryTaskCategories({ isActive: true }),
                { wrapper: createWrapper() }
            );

            await waitFor(() => {
                expect(result.current.isSuccess).toBe(true);
            });

            expect(mockRepository.query).toHaveBeenCalledWith({ isActive: true });
        });

        it('should fetch categories with search filter', async () => {
            mockRepository.query.mockResolvedValue([mockCategories[0]]);

            const { result } = renderHook(
                () => useComplementaryTaskCategories({ search: 'Security' }),
                { wrapper: createWrapper() }
            );

            await waitFor(() => {
                expect(result.current.isSuccess).toBe(true);
            });

            expect(mockRepository.query).toHaveBeenCalledWith({ search: 'Security' });
        });

        it('should handle loading state', () => {
            mockRepository.query.mockReturnValue(new Promise(() => {})); // Never resolves

            const { result } = renderHook(() => useComplementaryTaskCategories(), {
                wrapper: createWrapper()
            });

            expect(result.current.isLoading).toBe(true);
        });

        it('should handle error state', async () => {
            mockRepository.query.mockRejectedValue(new Error('Network error'));

            const { result } = renderHook(() => useComplementaryTaskCategories(), {
                wrapper: createWrapper()
            });

            await waitFor(() => {
                expect(result.current.isError).toBe(true);
            });
        });
    });

    /**
     * Single Category Query (US 4.1.14 - View Single Category)
     */
    describe('useComplementaryTaskCategory - Get Single Category', () => {
        it('should fetch category by ID', async () => {
            mockRepository.getById.mockResolvedValue(mockCategories[0]);

            const { result } = renderHook(
                () => useComplementaryTaskCategory('cat-1'),
                { wrapper: createWrapper() }
            );

            await waitFor(() => {
                expect(result.current.isSuccess).toBe(true);
            });

            expect(result.current.data).toEqual(mockCategories[0]);
            expect(mockRepository.getById).toHaveBeenCalledWith('cat-1');
        });

        it('should not fetch when ID is undefined', () => {
            const { result } = renderHook(
                () => useComplementaryTaskCategory(undefined),
                { wrapper: createWrapper() }
            );

            expect(result.current.isLoading).toBe(false);
            expect(mockRepository.getById).not.toHaveBeenCalled();
        });
    });

    /**
     * Next Code Query (US 4.1.14 - Auto-generate Code)
     */
    describe('useNextCategoryCode - Generate Next Code', () => {
        it('should fetch next available code', async () => {
            mockRepository.getNextCode.mockResolvedValue('CTC004');

            const { result } = renderHook(() => useNextCategoryCode(), {
                wrapper: createWrapper()
            });

            await waitFor(() => {
                expect(result.current.isSuccess).toBe(true);
            });

            expect(result.current.data).toBe('CTC004');
        });
    });

    /**
     * Create Mutation (US 4.1.14 - CRUD Create)
     */
    describe('useComplementaryTaskCategoryMutations - Create', () => {
        it('should create category successfully', async () => {
            const newCategory = {
                code: 'CTC004',
                name: 'Waste Removal',
                description: 'Vessel waste disposal',
                categoryType: 'CleaningAndHousekeeping' as CategoryType,
                defaultDurationMinutes: 30
            };

            const createdCategory = {
                ...newCategory,
                id: 'cat-4',
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            mockRepository.create.mockResolvedValue(createdCategory);

            const { result } = renderHook(() => useComplementaryTaskCategoryMutations(), {
                wrapper: createWrapper()
            });

            await act(async () => {
                await result.current.createCategory.mutateAsync(newCategory);
            });

            expect(mockRepository.create).toHaveBeenCalledWith(newCategory);
            expect(mockToast).toHaveBeenCalledWith(
                expect.objectContaining({
                    title: expect.stringContaining('Created')
                })
            );
        });

        it('should show error toast on create failure', async () => {
            mockRepository.create.mockRejectedValue(new Error('Code already exists'));

            const { result } = renderHook(() => useComplementaryTaskCategoryMutations(), {
                wrapper: createWrapper()
            });

            await act(async () => {
                try {
                    await result.current.createCategory.mutateAsync({
                        code: 'CTC001',
                        name: 'Test',
                        description: 'Test',
                        categoryType: 'Other'
                    });
                } catch (e) {
                    // Expected to throw
                }
            });

            expect(mockToast).toHaveBeenCalledWith(
                expect.objectContaining({
                    variant: 'destructive'
                })
            );
        });
    });

    /**
     * Update Mutation (US 4.1.14 - CRUD Update)
     */
    describe('useComplementaryTaskCategoryMutations - Update', () => {
        it('should update category successfully', async () => {
            const updatedCategory = {
                ...mockCategories[0],
                name: 'Updated Security Check'
            };

            mockRepository.update.mockResolvedValue(updatedCategory);

            const { result } = renderHook(() => useComplementaryTaskCategoryMutations(), {
                wrapper: createWrapper()
            });

            await act(async () => {
                await result.current.updateCategory.mutateAsync({
                    id: 'cat-1',
                    data: { name: 'Updated Security Check' }
                });
            });

            expect(mockRepository.update).toHaveBeenCalledWith('cat-1', { name: 'Updated Security Check' });
            expect(mockToast).toHaveBeenCalledWith(
                expect.objectContaining({
                    title: expect.stringContaining('Updated')
                })
            );
        });

        it('should update category type', async () => {
            mockRepository.update.mockResolvedValue({
                ...mockCategories[0],
                categoryType: 'Maintenance'
            });

            const { result } = renderHook(() => useComplementaryTaskCategoryMutations(), {
                wrapper: createWrapper()
            });

            await act(async () => {
                await result.current.updateCategory.mutateAsync({
                    id: 'cat-1',
                    data: { categoryType: 'Maintenance' }
                });
            });

            expect(mockRepository.update).toHaveBeenCalledWith('cat-1', { categoryType: 'Maintenance' });
        });

        it('should update default duration', async () => {
            mockRepository.update.mockResolvedValue({
                ...mockCategories[0],
                defaultDurationMinutes: 120
            });

            const { result } = renderHook(() => useComplementaryTaskCategoryMutations(), {
                wrapper: createWrapper()
            });

            await act(async () => {
                await result.current.updateCategory.mutateAsync({
                    id: 'cat-1',
                    data: { defaultDurationMinutes: 120 }
                });
            });

            expect(mockRepository.update).toHaveBeenCalledWith('cat-1', { defaultDurationMinutes: 120 });
        });

        it('should deactivate category', async () => {
            mockRepository.update.mockResolvedValue({
                ...mockCategories[0],
                isActive: false
            });

            const { result } = renderHook(() => useComplementaryTaskCategoryMutations(), {
                wrapper: createWrapper()
            });

            await act(async () => {
                await result.current.updateCategory.mutateAsync({
                    id: 'cat-1',
                    data: { isActive: false }
                });
            });

            expect(mockRepository.update).toHaveBeenCalledWith('cat-1', { isActive: false });
        });

        it('should show error toast on update failure', async () => {
            mockRepository.update.mockRejectedValue(new Error('Name already exists'));

            const { result } = renderHook(() => useComplementaryTaskCategoryMutations(), {
                wrapper: createWrapper()
            });

            await act(async () => {
                try {
                    await result.current.updateCategory.mutateAsync({
                        id: 'cat-1',
                        data: { name: 'Existing Name' }
                    });
                } catch (e) {
                    // Expected to throw
                }
            });

            expect(mockToast).toHaveBeenCalledWith(
                expect.objectContaining({
                    variant: 'destructive'
                })
            );
        });
    });

    /**
     * Delete Mutation (US 4.1.14 - CRUD Delete)
     */
    describe('useComplementaryTaskCategoryMutations - Delete', () => {
        it('should delete category successfully', async () => {
            mockRepository.delete.mockResolvedValue(undefined);

            const { result } = renderHook(() => useComplementaryTaskCategoryMutations(), {
                wrapper: createWrapper()
            });

            await act(async () => {
                await result.current.deleteCategory.mutateAsync('cat-1');
            });

            expect(mockRepository.delete).toHaveBeenCalledWith('cat-1');
            expect(mockToast).toHaveBeenCalledWith(
                expect.objectContaining({
                    title: expect.stringContaining('Deleted')
                })
            );
        });

        it('should show error toast on delete failure', async () => {
            mockRepository.delete.mockRejectedValue(new Error('Cannot delete'));

            const { result } = renderHook(() => useComplementaryTaskCategoryMutations(), {
                wrapper: createWrapper()
            });

            await act(async () => {
                try {
                    await result.current.deleteCategory.mutateAsync('cat-1');
                } catch (e) {
                    // Expected to throw
                }
            });

            expect(mockToast).toHaveBeenCalledWith(
                expect.objectContaining({
                    variant: 'destructive'
                })
            );
        });
    });

    /**
     * US 4.1.14 Acceptance Criteria - Filter by Category Types
     */
    describe('US 4.1.14 - Filter by Category Types', () => {
        it('should filter Safety and Security categories', async () => {
            const securityCategories = mockCategories.filter(c => c.categoryType === 'SafetyAndSecurity');
            mockRepository.query.mockResolvedValue(securityCategories);

            const { result } = renderHook(
                () => useComplementaryTaskCategories({ categoryType: 'SafetyAndSecurity' }),
                { wrapper: createWrapper() }
            );

            await waitFor(() => {
                expect(result.current.isSuccess).toBe(true);
            });

            expect(result.current.data?.every(c => c.categoryType === 'SafetyAndSecurity')).toBe(true);
        });

        it('should filter Maintenance categories', async () => {
            const maintenanceCategories = mockCategories.filter(c => c.categoryType === 'Maintenance');
            mockRepository.query.mockResolvedValue(maintenanceCategories);

            const { result } = renderHook(
                () => useComplementaryTaskCategories({ categoryType: 'Maintenance' }),
                { wrapper: createWrapper() }
            );

            await waitFor(() => {
                expect(result.current.isSuccess).toBe(true);
            });

            expect(result.current.data?.every(c => c.categoryType === 'Maintenance')).toBe(true);
        });

        it('should filter Cleaning and Housekeeping categories', async () => {
            const cleaningCategories = mockCategories.filter(c => c.categoryType === 'CleaningAndHousekeeping');
            mockRepository.query.mockResolvedValue(cleaningCategories);

            const { result } = renderHook(
                () => useComplementaryTaskCategories({ categoryType: 'CleaningAndHousekeeping' }),
                { wrapper: createWrapper() }
            );

            await waitFor(() => {
                expect(result.current.isSuccess).toBe(true);
            });

            expect(result.current.data?.every(c => c.categoryType === 'CleaningAndHousekeeping')).toBe(true);
        });
    });
});

