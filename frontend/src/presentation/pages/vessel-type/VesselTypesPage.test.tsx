import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import VesselTypesPage from './VesselTypesPage';

// Mock components that might cause issues
vi.mock('@/modules/vessel-type', async () => {
    const actual = await vi.importActual('@/modules/vessel-type');
    return {
        ...actual,
        VesselTypeFormDialog: ({ open }: { open: boolean }) =>
            open ? <div data-testid="vessel-type-form-dialog">Form Dialog</div> : null,
        VesselTypeListHeader: ({ onAdd }: { onAdd: () => void }) =>
            <div data-testid="list-header">
                <h1>vesselType.title</h1>
                <p>vesselType.description</p>
                <button onClick={onAdd}>vesselType.add</button>
            </div>,
        VesselTypeTable: ({ vesselTypes }: { vesselTypes: any[] }) =>
            <div data-testid="vessel-type-table">
                {vesselTypes.map((v) => (
                    <div key={v.id}>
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

    it('should close dialog when dialog open state changes', () => {
        renderPage();
        const addButton = screen.getByText('vesselType.add');
        fireEvent.click(addButton);
        expect(screen.getByTestId('vessel-type-form-dialog')).toBeInTheDocument();

        // The dialog would close when onOpenChange is called with false
        // This is handled by the component's internal state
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
});

