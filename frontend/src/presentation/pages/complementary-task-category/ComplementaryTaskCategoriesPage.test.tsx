/**
 * Page Tests - US 4.1.14: Complementary Task Categories Page
 * SUT = React Component (ComplementaryTaskCategoriesPage)
 *
 * Tests that the SPA allows users to view, search, and manage categories efficiently
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ComplementaryTaskCategoriesPage } from './ComplementaryTaskCategoriesPage';
import { ComplementaryTaskCategory, CategoryType } from '@/domain/complementary-task-category/entities/ComplementaryTaskCategory';

// Mock hooks
const mockUseComplementaryTaskCategories = vi.fn();
const mockUseComplementaryTaskCategoryMutations = vi.fn();

vi.mock('@/presentation/hooks/complementary-task-category/useComplementaryTaskCategories', () => ({
    useComplementaryTaskCategories: () => mockUseComplementaryTaskCategories(),
    useComplementaryTaskCategoryMutations: () => mockUseComplementaryTaskCategoryMutations()
}));

// Mock dialog component
vi.mock('@/presentation/components/complementary-task-category/ComplementaryTaskCategoryDialog', () => ({
    ComplementaryTaskCategoryDialog: ({ open }: { open: boolean }) =>
        open ? <div data-testid="category-dialog">Dialog Open</div> : null
}));

// Mock i18n
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string | object, options?: object) => {
            if (typeof fallback === 'string') return fallback;
            if (typeof fallback === 'object' && 'count' in fallback) {
                return `Showing ${fallback.count} category(ies)`;
            }
            const translations: Record<string, string> = {
                'complementaryTaskCategory.title': 'Complementary Task Categories',
                'complementaryTaskCategory.create': 'Add Category',
                'complementaryTaskCategory.searchPlaceholder': 'Search by code, name or description...',
                'complementaryTaskCategory.filter.categoryType': 'Category Type',
                'complementaryTaskCategory.filter.status': 'Status',
                'complementaryTaskCategory.type.SafetyAndSecurity': 'Safety & Security',
                'complementaryTaskCategory.type.Maintenance': 'Maintenance',
                'complementaryTaskCategory.type.CleaningAndHousekeeping': 'Cleaning & Housekeeping',
                'complementaryTaskCategory.type.Other': 'Other',
                'complementaryTaskCategory.table.code': 'Code',
                'complementaryTaskCategory.table.name': 'Name',
                'complementaryTaskCategory.table.type': 'Type',
                'complementaryTaskCategory.table.duration': 'Default Duration',
                'complementaryTaskCategory.table.impact': 'Expected Impact',
                'complementaryTaskCategory.table.status': 'Status',
                'complementaryTaskCategory.noRecords': 'No categories found.',
                'common.search': 'Search',
                'common.all': 'All',
                'common.active': 'Active',
                'common.inactive': 'Inactive',
                'common.actions': 'Actions',
                'common.edit': 'Edit',
                'common.delete': 'Delete',
                'common.clearFilters': 'Clear Filters',
                'common.loading': 'Loading...',
            };
            return translations[key] || key;
        }
    })
}));

// Test data - example categories from US 4.1.14
const mockCategories: ComplementaryTaskCategory[] = [
    {
        id: 'cat-1',
        code: 'CTC001',
        name: 'Onboard Security Check',
        description: 'Comprehensive security inspection of the vessel',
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
        description: 'Repair and maintenance work on vessel hull',
        categoryType: 'Maintenance',
        defaultDurationMinutes: 480,
        expectedImpact: 'may require extended berth time',
        isActive: true,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01')
    },
    {
        id: 'cat-3',
        code: 'CTC003',
        name: 'Deck Cleaning',
        description: 'Thorough cleaning of all deck areas',
        categoryType: 'CleaningAndHousekeeping',
        defaultDurationMinutes: 45,
        isActive: false,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01')
    },
    {
        id: 'cat-4',
        code: 'CTC004',
        name: 'Customs Inspection',
        description: 'Official customs cargo inspection',
        categoryType: 'SafetyAndSecurity',
        defaultDurationMinutes: 120,
        isActive: true,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01')
    }
];

const createQueryClient = () => new QueryClient({
    defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false }
    }
});

const renderPage = () => {
    const queryClient = createQueryClient();
    return render(
        <QueryClientProvider client={queryClient}>
            <BrowserRouter>
                <ComplementaryTaskCategoriesPage />
            </BrowserRouter>
        </QueryClientProvider>
    );
};

describe('ComplementaryTaskCategoriesPage - US 4.1.14', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        mockUseComplementaryTaskCategories.mockReturnValue({
            data: mockCategories,
            isLoading: false
        });

        mockUseComplementaryTaskCategoryMutations.mockReturnValue({
            deleteCategory: {
                mutateAsync: vi.fn().mockResolvedValue(undefined)
            }
        });
    });

    /**
     * Page Structure Tests
     */
    describe('Page Structure', () => {
        it('should render page title', () => {
            renderPage();
            expect(screen.getByText('Complementary Task Categories')).toBeInTheDocument();
        });

        it('should render Add Category button', () => {
            renderPage();
            expect(screen.getByText('Add Category')).toBeInTheDocument();
        });

        it('should render search input', () => {
            renderPage();
            expect(screen.getByPlaceholderText('Search by code, name or description...')).toBeInTheDocument();
        });

        it('should render category type filter', () => {
            renderPage();
            expect(screen.getByText('Category Type')).toBeInTheDocument();
        });

        it('should render status filter', () => {
            renderPage();
            expect(screen.getByText('Status')).toBeInTheDocument();
        });

        it('should render clear filters button', () => {
            renderPage();
            expect(screen.getByText('Clear Filters')).toBeInTheDocument();
        });
    });

    /**
     * Table Display Tests (US 4.1.14 - View Categories)
     */
    describe('Table Display - View Categories', () => {
        it('should display table headers', () => {
            renderPage();

            expect(screen.getByText('Code')).toBeInTheDocument();
            expect(screen.getByText('Name')).toBeInTheDocument();
            expect(screen.getByText('Type')).toBeInTheDocument();
            expect(screen.getByText('Default Duration')).toBeInTheDocument();
            expect(screen.getByText('Expected Impact')).toBeInTheDocument();
        });

        it('should display category codes (e.g., CTC001)', () => {
            renderPage();

            expect(screen.getByText('CTC001')).toBeInTheDocument();
            expect(screen.getByText('CTC002')).toBeInTheDocument();
            expect(screen.getByText('CTC003')).toBeInTheDocument();
        });

        it('should display category names', () => {
            renderPage();

            expect(screen.getByText('Onboard Security Check')).toBeInTheDocument();
            expect(screen.getByText('Hull Repair')).toBeInTheDocument();
            expect(screen.getByText('Deck Cleaning')).toBeInTheDocument();
        });

        it('should display category types with badges', () => {
            renderPage();

            expect(screen.getAllByText('Safety & Security').length).toBeGreaterThanOrEqual(1);
            expect(screen.getByText('Maintenance')).toBeInTheDocument();
            expect(screen.getByText('Cleaning & Housekeeping')).toBeInTheDocument();
        });

        it('should display expected impact when available', () => {
            renderPage();

            expect(screen.getByText('typically 1h delay')).toBeInTheDocument();
            expect(screen.getByText('may require extended berth time')).toBeInTheDocument();
        });

        it('should display active/inactive status badges', () => {
            renderPage();

            const activeBadges = screen.getAllByText('Active');
            const inactiveBadges = screen.getAllByText('Inactive');

            expect(activeBadges.length).toBeGreaterThanOrEqual(1);
            expect(inactiveBadges.length).toBeGreaterThanOrEqual(1);
        });

        it('should display result count', () => {
            renderPage();

            expect(screen.getByText(/Showing 4 category/)).toBeInTheDocument();
        });
    });

    /**
     * Loading State
     */
    describe('Loading State', () => {
        it('should show loading indicator while fetching data', () => {
            mockUseComplementaryTaskCategories.mockReturnValue({
                data: undefined,
                isLoading: true
            });

            renderPage();

            // There may be multiple Loading... texts, just verify at least one exists
            const loadingElements = screen.getAllByText('Loading...');
            expect(loadingElements.length).toBeGreaterThanOrEqual(1);
        });
    });

    /**
     * Empty State
     */
    describe('Empty State', () => {
        it('should show no records message when no categories exist', () => {
            mockUseComplementaryTaskCategories.mockReturnValue({
                data: [],
                isLoading: false
            });

            renderPage();

            expect(screen.getByText('No categories found.')).toBeInTheDocument();
        });
    });

    /**
     * Search Functionality (US 4.1.14 - Search)
     */
    describe('Search Functionality', () => {
        it('should update search filter on input', async () => {
            renderPage();

            const searchInput = screen.getByPlaceholderText('Search by code, name or description...');
            fireEvent.change(searchInput, { target: { value: 'Security' } });

            expect(searchInput).toHaveValue('Security');
        });

        it('should clear search on clear filters click', async () => {
            renderPage();

            const searchInput = screen.getByPlaceholderText('Search by code, name or description...');
            fireEvent.change(searchInput, { target: { value: 'Security' } });

            const clearButton = screen.getByText('Clear Filters');
            fireEvent.click(clearButton);

            expect(searchInput).toHaveValue('');
        });
    });

    /**
     * Create Category (US 4.1.14 - CRUD)
     */
    describe('Create Category - CRUD Operations', () => {
        it('should open dialog when Add Category button is clicked', async () => {
            renderPage();

            const addButton = screen.getByText('Add Category');
            fireEvent.click(addButton);

            await waitFor(() => {
                expect(screen.getByTestId('category-dialog')).toBeInTheDocument();
            });
        });
    });

    /**
     * Edit Category (US 4.1.14 - CRUD)
     */
    describe('Edit Category - CRUD Operations', () => {
        it('should open dialog when row is clicked', async () => {
            renderPage();

            const categoryRow = screen.getByText('Onboard Security Check').closest('tr');
            fireEvent.click(categoryRow!);

            await waitFor(() => {
                expect(screen.getByTestId('category-dialog')).toBeInTheDocument();
            });
        });

        it('should open dialog when edit button is clicked', async () => {
            renderPage();

            const editButtons = screen.getAllByTitle('Edit');
            fireEvent.click(editButtons[0]);

            await waitFor(() => {
                expect(screen.getByTestId('category-dialog')).toBeInTheDocument();
            });
        });
    });

    /**
     * Delete Category (US 4.1.14 - CRUD)
     */
    describe('Delete Category - CRUD Operations', () => {
        it('should have delete buttons for each category', () => {
            renderPage();

            const deleteButtons = screen.getAllByTitle('Delete');
            expect(deleteButtons.length).toBe(4);
        });

        it('should call delete mutation when delete is confirmed', async () => {
            const deleteMock = vi.fn().mockResolvedValue(undefined);
            mockUseComplementaryTaskCategoryMutations.mockReturnValue({
                deleteCategory: {
                    mutateAsync: deleteMock
                }
            });

            // Mock confirm dialog
            vi.spyOn(window, 'confirm').mockReturnValue(true);

            renderPage();

            const deleteButtons = screen.getAllByTitle('Delete');
            fireEvent.click(deleteButtons[0]);

            await waitFor(() => {
                expect(deleteMock).toHaveBeenCalledWith('cat-1');
            });
        });

        it('should not delete when confirmation is cancelled', async () => {
            const deleteMock = vi.fn().mockResolvedValue(undefined);
            mockUseComplementaryTaskCategoryMutations.mockReturnValue({
                deleteCategory: {
                    mutateAsync: deleteMock
                }
            });

            // Mock confirm dialog to return false
            vi.spyOn(window, 'confirm').mockReturnValue(false);

            renderPage();

            const deleteButtons = screen.getAllByTitle('Delete');
            fireEvent.click(deleteButtons[0]);

            expect(deleteMock).not.toHaveBeenCalled();
        });
    });

    /**
     * Category Type Display (US 4.1.14 Examples)
     */
    describe('Category Type Display - US 4.1.14 Examples', () => {
        it('should display Safety & Security category type correctly', () => {
            mockUseComplementaryTaskCategories.mockReturnValue({
                data: [mockCategories[0]], // Security Check
                isLoading: false
            });

            renderPage();

            expect(screen.getByText('Safety & Security')).toBeInTheDocument();
        });

        it('should display Maintenance category type correctly', () => {
            mockUseComplementaryTaskCategories.mockReturnValue({
                data: [mockCategories[1]], // Hull Repair
                isLoading: false
            });

            renderPage();

            expect(screen.getByText('Maintenance')).toBeInTheDocument();
        });

        it('should display Cleaning & Housekeeping category type correctly', () => {
            mockUseComplementaryTaskCategories.mockReturnValue({
                data: [mockCategories[2]], // Deck Cleaning
                isLoading: false
            });

            renderPage();

            expect(screen.getByText('Cleaning & Housekeeping')).toBeInTheDocument();
        });
    });

    /**
     * Duration Display (US 4.1.14 - Optional Duration)
     */
    describe('Duration Display - Optional Default Duration', () => {
        it('should display duration in hours and minutes format for long durations', () => {
            mockUseComplementaryTaskCategories.mockReturnValue({
                data: [mockCategories[1]], // Hull Repair - 480 min = 8h
                isLoading: false
            });

            renderPage();

            // 480 minutes = 8h 0m
            expect(screen.getByText('8h 0m')).toBeInTheDocument();
        });

        it('should display duration in minutes format for short durations', () => {
            mockUseComplementaryTaskCategories.mockReturnValue({
                data: [mockCategories[2]], // Deck Cleaning - 45 min
                isLoading: false
            });

            renderPage();

            expect(screen.getByText('45m')).toBeInTheDocument();
        });

        it('should display dash when no duration is set', () => {
            mockUseComplementaryTaskCategories.mockReturnValue({
                data: [{
                    ...mockCategories[0],
                    defaultDurationMinutes: undefined
                }],
                isLoading: false
            });

            renderPage();

            // Should have dash indicator for missing duration
            const dashes = screen.getAllByText('-');
            expect(dashes.length).toBeGreaterThanOrEqual(1);
        });
    });

    /**
     * Expected Impact Display (US 4.1.14 - Optional Impact)
     */
    describe('Expected Impact Display - Optional Expected Impact', () => {
        it('should display expected impact text when available', () => {
            renderPage();

            expect(screen.getByText('typically 1h delay')).toBeInTheDocument();
        });

        it('should display dash when expected impact is not set', () => {
            mockUseComplementaryTaskCategories.mockReturnValue({
                data: [{
                    ...mockCategories[0],
                    expectedImpact: undefined
                }],
                isLoading: false
            });

            renderPage();

            // Should have dash indicator for missing impact
            const dashes = screen.getAllByText('-');
            expect(dashes.length).toBeGreaterThanOrEqual(1);
        });
    });
});

