import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import VesselTypesPage from './VesselTypesPage';

// Mock components that might cause issues
vi.mock('@/modules/vessel-type', async () => {
    const actual = await vi.importActual('@/modules/vessel-type');
    return {
        ...actual,
        VesselTypeFormDialog: ({ open, onOpenChange, vesselType }: { open: boolean; onOpenChange: (open: boolean) => void; vesselType: any }) =>
            open ? (
                <div data-testid="vessel-type-form-dialog">
                    Form Dialog
                    {vesselType && <span data-testid="editing-vessel">{vesselType.name}</span>}
                    <button data-testid="close-dialog-btn" onClick={() => onOpenChange(false)}>Close</button>
                    <button data-testid="keep-open-btn" onClick={() => onOpenChange(true)}>Keep Open</button>
                </div>
            ) : null,
        VesselTypeListHeader: ({ onAdd, onSearchChange, searchQuery }: { onAdd: () => void; onSearchChange: (value: string) => void; searchQuery: string }) =>
            <div data-testid="list-header">
                <h1>vesselType.title</h1>
                <p>vesselType.description</p>
                <input
                    data-testid="search-input"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search"
                />
                <button onClick={onAdd}>vesselType.add</button>
            </div>,
        VesselTypeTable: ({ vesselTypes, onRowClick }: { vesselTypes: any[]; onRowClick: (vesselType: any) => void }) =>
            <div data-testid="vessel-type-table">
                {vesselTypes.map((v) => (
                    <div key={v.id} onClick={() => onRowClick(v)} data-testid={`vessel-row-${v.id}`}>
                        <span>{v.name}</span>
                        <span>{v.capacity}</span>
                        <span>{v.description}</span>
                    </div>
                ))}
            </div>,
        VesselTypeLoadingState: () => <div>Loading vessel types...</div>,
        VesselTypeErrorState: ({ error }: { error: Error }) => <div>{error.message}</div>,
        useVesselTypeList: () => mockUseVesselTypeList,
    };
});

// Mock hooks
const mockUseVesselTypeList = {
    vesselTypes: [],
    isLoading: false,
    isError: false,
    error: null,
    searchQuery: '',
    setSearchQuery: vi.fn(),
};

// Mock i18n
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => key,
    }),
}));

// Mock toast
vi.mock('@/presentation/hooks/use-toast', () => ({
    toast: vi.fn(),
}));

// Mock query client
vi.mock('@tanstack/react-query', async () => {
    const actual = await vi.importActual('@tanstack/react-query');
    return {
        ...actual,
        useQueryClient: () => ({
            invalidateQueries: vi.fn(),
        }),
    };
});

describe('VesselTypesPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockUseVesselTypeList.vesselTypes = [];
        mockUseVesselTypeList.isLoading = false;
        mockUseVesselTypeList.isError = false;
        mockUseVesselTypeList.searchQuery = '';
    });

    const renderPage = () => {
        return render(
            <BrowserRouter>
                <VesselTypesPage />
            </BrowserRouter>
        );
    };

    it('should render the page title', () => {
        renderPage();
        expect(screen.getByText('vesselType.title')).toBeInTheDocument();
        expect(screen.getByText('vesselType.description')).toBeInTheDocument();
    });

    it('should show loading state', () => {
        mockUseVesselTypeList.isLoading = true;
        renderPage();
        expect(screen.getByText('Loading vessel types...')).toBeInTheDocument();
        // Check that the main content is not present when loading
        expect(screen.queryByText('vesselType.title')).not.toBeInTheDocument();
    });

    it('should show error state', () => {
        mockUseVesselTypeList.isError = true;
        // @ts-ignore
        mockUseVesselTypeList.error = new Error('Failed to load vessel types');
        renderPage();
        expect(screen.getByText(/Failed to load vessel types/i)).toBeInTheDocument();
    });

    it('should open create dialog when add button is clicked', () => {
        renderPage();
        const addButton = screen.getByText('vesselType.add');
        fireEvent.click(addButton);
        expect(screen.getByTestId('vessel-type-form-dialog')).toBeInTheDocument();
    });

    it('should display vessel types in the table', () => {
        const mockTypes = [
            {
                id: 1,
                name: 'Container Ship',
                description: 'Large container vessel',
                capacity: 10000,
                length: 400,
                beam: 60,
                draft: 16,
                maxNumberOfRows: 20,
                maxNumberOfBays: 40,
                maxNumberOfTiers: 10
            }
        ];
        // @ts-ignore
        mockUseVesselTypeList.vesselTypes = mockTypes;

        renderPage();
        expect(screen.getByText('Container Ship')).toBeInTheDocument();
        expect(screen.getByText('10000')).toBeInTheDocument();
        expect(screen.getByText('Large container vessel')).toBeInTheDocument();
    });

    it('should handle empty vessel types list', () => {
        mockUseVesselTypeList.vesselTypes = [];
        renderPage();
        expect(screen.getByTestId('vessel-type-table')).toBeInTheDocument();
    });

    it('should display multiple vessel types', () => {
        const mockTypes = [
            {
                id: 1,
                name: 'Container Ship',
                description: 'Large container vessel',
                capacity: 10000,
                length: 400,
                beam: 60,
                draft: 16,
                maxNumberOfRows: 20,
                maxNumberOfBays: 40,
                maxNumberOfTiers: 10
            },
            {
                id: 2,
                name: 'Bulk Carrier',
                description: 'Dry bulk cargo vessel',
                capacity: 8000,
                length: 350,
                beam: 55,
                draft: 14,
                maxNumberOfRows: 15,
                maxNumberOfBays: 30,
                maxNumberOfTiers: 8
            }
        ];
        // @ts-ignore
        mockUseVesselTypeList.vesselTypes = mockTypes;

        renderPage();
        expect(screen.getByText('Container Ship')).toBeInTheDocument();
        expect(screen.getByText('Bulk Carrier')).toBeInTheDocument();
        expect(screen.getByText('10000')).toBeInTheDocument();
        expect(screen.getByText('8000')).toBeInTheDocument();
    });

    it('should handle vessel types with optional fields', () => {
        const mockTypes = [
            {
                id: 1,
                name: 'Basic Vessel',
                capacity: 5000,
                length: 300,
                beam: 50,
                draft: 12,
                maxNumberOfRows: 10,
                maxNumberOfBays: 20,
                maxNumberOfTiers: 6
                // description is optional and omitted
            }
        ];
        // @ts-ignore
        mockUseVesselTypeList.vesselTypes = mockTypes;

        renderPage();
        expect(screen.getByText('Basic Vessel')).toBeInTheDocument();
        expect(screen.getByText('5000')).toBeInTheDocument();
    });

    it('should open edit dialog when vessel type row is clicked', () => {
        const mockType = {
            id: 1,
            name: 'Container Ship',
            description: 'Large container vessel',
            capacity: 10000,
            length: 400,
            beam: 60,
            draft: 16,
            maxNumberOfRows: 20,
            maxNumberOfBays: 40,
            maxNumberOfTiers: 10
        };
        // @ts-ignore
        mockUseVesselTypeList.vesselTypes = [mockType];

        renderPage();

        // Click on the vessel type row
        const vesselRow = screen.getByTestId('vessel-row-1');
        fireEvent.click(vesselRow);

        // Check that the dialog opened with the selected vessel type
        expect(screen.getByTestId('vessel-type-form-dialog')).toBeInTheDocument();
        expect(screen.getByTestId('editing-vessel')).toHaveTextContent('Container Ship');
    });

    it('should reset selected vessel type when dialog is closed', () => {
        const mockType = {
            id: 1,
            name: 'Container Ship',
            description: 'Large container vessel',
            capacity: 10000,
            length: 400,
            beam: 60,
            draft: 16,
            maxNumberOfRows: 20,
            maxNumberOfBays: 40,
            maxNumberOfTiers: 10
        };
        // @ts-ignore
        mockUseVesselTypeList.vesselTypes = [mockType];

        renderPage();

        // Open edit dialog by clicking a row
        const vesselRow = screen.getByTestId('vessel-row-1');
        fireEvent.click(vesselRow);

        // Verify dialog is open with vessel type
        expect(screen.getByTestId('vessel-type-form-dialog')).toBeInTheDocument();
        expect(screen.getByTestId('editing-vessel')).toHaveTextContent('Container Ship');

        // Close the dialog
        const closeButton = screen.getByTestId('close-dialog-btn');
        fireEvent.click(closeButton);

        // Dialog should be closed (selectedVesselType is reset)
        expect(screen.queryByTestId('vessel-type-form-dialog')).not.toBeInTheDocument();
    });

    it('should not reset selected vessel type when dialog remains open', () => {
        const mockType = {
            id: 1,
            name: 'Container Ship',
            description: 'Large container vessel',
            capacity: 10000,
            length: 400,
            beam: 60,
            draft: 16,
            maxNumberOfRows: 20,
            maxNumberOfBays: 40,
            maxNumberOfTiers: 10
        };
        // @ts-ignore
        mockUseVesselTypeList.vesselTypes = [mockType];

        renderPage();

        // Open edit dialog by clicking a row
        const vesselRow = screen.getByTestId('vessel-row-1');
        fireEvent.click(vesselRow);

        // Verify dialog is open with vessel type
        expect(screen.getByTestId('vessel-type-form-dialog')).toBeInTheDocument();
        expect(screen.getByTestId('editing-vessel')).toHaveTextContent('Container Ship');

        // Call onOpenChange with true (keeps dialog open)
        const keepOpenButton = screen.getByTestId('keep-open-btn');
        fireEvent.click(keepOpenButton);

        // Dialog should still be open and vessel type should still be set
        expect(screen.getByTestId('vessel-type-form-dialog')).toBeInTheDocument();
        expect(screen.getByTestId('editing-vessel')).toHaveTextContent('Container Ship');
    });

    it('should handle search query changes', () => {
        const mockSetSearchQuery = vi.fn();
        mockUseVesselTypeList.setSearchQuery = mockSetSearchQuery;
        mockUseVesselTypeList.searchQuery = '';

        renderPage();

        const searchInput = screen.getByTestId('search-input');
        fireEvent.change(searchInput, { target: { value: 'Container' } });

        expect(mockSetSearchQuery).toHaveBeenCalledWith('Container');
    });

    it('should maintain search query value in input', () => {
        mockUseVesselTypeList.searchQuery = 'Bulk Carrier';

        renderPage();

        const searchInput = screen.getByTestId('search-input') as HTMLInputElement;
        expect(searchInput.value).toBe('Bulk Carrier');
    });
});
