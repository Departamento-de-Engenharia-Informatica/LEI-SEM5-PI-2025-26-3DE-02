import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import VesselRecordsPage from './VesselRecordsPage';

// Mock loading state
vi.mock('@/presentation/components/vessel-record/VesselRecordLoadingState', () => ({
    VesselRecordLoadingState: () => <div>Loading vessel records...</div>,
}));

// Mock error state
vi.mock('@/presentation/components/vessel-record/VesselRecordErrorState', () => ({
    VesselRecordErrorState: ({ error }: { error: Error }) => <div>{error.message}</div>,
}));

// Mock form dialog with proper callbacks
vi.mock('@/presentation/components/vessel-record/VesselRecordFormDialog', () => ({
    VesselRecordFormDialog: ({ open, onOpenChange, vesselRecord }: { open: boolean; onOpenChange: (open: boolean) => void; vesselRecord: any }) =>
        open ? (
            <div data-testid="vessel-record-form-dialog">
                Form Dialog
                {vesselRecord && <span data-testid="editing-vessel">{vesselRecord.name}</span>}
                <button data-testid="close-dialog-btn" onClick={() => onOpenChange(false)}>Close</button>
                <button data-testid="keep-open-btn" onClick={() => onOpenChange(true)}>Keep Open</button>
            </div>
        ) : null,
}));

// Mock list header with search
vi.mock('@/presentation/components/vessel-record/VesselRecordListHeader', () => ({
    VesselRecordListHeader: ({ onAdd, onSearchChange, searchQuery }: { onAdd: () => void; onSearchChange: (value: string) => void; searchQuery: string }) =>
        <div data-testid="list-header">
            <h1>vesselRecord.title</h1>
            <p>vesselRecord.description</p>
            <input
                data-testid="search-input"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search"
            />
            <button onClick={onAdd}>vesselRecord.add</button>
        </div>,
}));

// Mock table with row click
vi.mock('@/presentation/components/vessel-record/VesselRecordTable', () => ({
    VesselRecordTable: ({ vesselRecords, onRowClick }: { vesselRecords: any[]; onRowClick: (vesselRecord: any) => void }) =>
        <div data-testid="vessel-record-table">
            {vesselRecords.map((v) => (
                <div key={v.imoNumber} onClick={() => onRowClick(v)} data-testid={`vessel-row-${v.imoNumber}`}>
                    <span>{v.name}</span>
                    <span>{v.imoNumber}</span>
                    <span>{v.vesselOwner}</span>
                </div>
            ))}
        </div>,
}));

// Mock hooks
const mockUseVesselRecordList = {
    vesselRecords: [],
    isLoading: false,
    isError: false,
    error: null,
    searchQuery: '',
    setSearchQuery: vi.fn(),
};

vi.mock('@/presentation/hooks/vessel-record/useVesselRecordList', () => ({
    useVesselRecordList: () => mockUseVesselRecordList,
}));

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

describe('VesselRecordsPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockUseVesselRecordList.vesselRecords = [];
        mockUseVesselRecordList.isLoading = false;
        mockUseVesselRecordList.isError = false;
        mockUseVesselRecordList.searchQuery = '';
    });

    const renderPage = () => {
        return render(
            <BrowserRouter>
                <VesselRecordsPage />
            </BrowserRouter>
        );
    };

    it('should render the page title', () => {
        renderPage();
        expect(screen.getByText('vesselRecord.title')).toBeInTheDocument();
        expect(screen.getByText('vesselRecord.description')).toBeInTheDocument();
    });

    it('should show loading state', () => {
        mockUseVesselRecordList.isLoading = true;
        renderPage();
        expect(screen.getByText('Loading vessel records...')).toBeInTheDocument();
        // Check that the main content is not present when loading
        expect(screen.queryByText('vesselRecord.title')).not.toBeInTheDocument();
    });

    it('should show error state', () => {
        mockUseVesselRecordList.isError = true;
        // @ts-ignore
        mockUseVesselRecordList.error = new Error('Failed to load vessel records');
        renderPage();
        expect(screen.getByText(/Failed to load vessel records/i)).toBeInTheDocument();
    });

    it('should open create dialog when add button is clicked', () => {
        renderPage();
        const addButton = screen.getByText('vesselRecord.add');
        fireEvent.click(addButton);
        expect(screen.getByTestId('vessel-record-form-dialog')).toBeInTheDocument();
    });

    it('should display vessel records in the table', () => {
        const mockRecords = [
            {
                imoNumber: '9234567',
                name: 'Test Vessel',
                vesselOwner: 'Test Owner',
                vesselOperator: 'Test Operator',
                length: 300,
                beam: 40,
                draft: 15,
                vesselTypeId: 1
            }
        ];
        // @ts-ignore
        mockUseVesselRecordList.vesselRecords = mockRecords;

        renderPage();
        expect(screen.getByText('Test Vessel')).toBeInTheDocument();
        expect(screen.getByText('9234567')).toBeInTheDocument();
        expect(screen.getByText('Test Owner')).toBeInTheDocument();
    });

    it('should handle empty vessel records list', () => {
        mockUseVesselRecordList.vesselRecords = [];
        renderPage();
        expect(screen.getByTestId('vessel-record-table')).toBeInTheDocument();
    });

    it('should display multiple vessel records', () => {
        const mockRecords = [
            {
                imoNumber: '9234567',
                name: 'Test Vessel 1',
                vesselOwner: 'Owner 1',
                vesselOperator: 'Operator 1',
                length: 300,
                beam: 40,
                draft: 15,
                vesselTypeId: 1
            },
            {
                imoNumber: '9234568',
                name: 'Test Vessel 2',
                vesselOwner: 'Owner 2',
                vesselOperator: 'Operator 2',
                length: 350,
                beam: 45,
                draft: 16,
                vesselTypeId: 2
            }
        ];
        // @ts-ignore
        mockUseVesselRecordList.vesselRecords = mockRecords;

        renderPage();
        expect(screen.getByText('Test Vessel 1')).toBeInTheDocument();
        expect(screen.getByText('Test Vessel 2')).toBeInTheDocument();
        expect(screen.getByText('9234567')).toBeInTheDocument();
        expect(screen.getByText('9234568')).toBeInTheDocument();
    });

    it('should open edit dialog when vessel record row is clicked', () => {
        const mockRecord = {
            imoNumber: '9234567',
            name: 'Test Vessel',
            vesselOwner: 'Test Owner',
            vesselOperator: 'Test Operator',
            length: 300,
            beam: 40,
            draft: 15,
            vesselTypeId: 1
        };
        // @ts-ignore
        mockUseVesselRecordList.vesselRecords = [mockRecord];

        renderPage();

        // Click on the vessel record row
        const vesselRow = screen.getByTestId('vessel-row-9234567');
        fireEvent.click(vesselRow);

        // Check that the dialog opened with the selected vessel record
        expect(screen.getByTestId('vessel-record-form-dialog')).toBeInTheDocument();
        expect(screen.getByTestId('editing-vessel')).toHaveTextContent('Test Vessel');
    });

    it('should reset selected vessel record when dialog is closed', () => {
        const mockRecord = {
            imoNumber: '9234567',
            name: 'Test Vessel',
            vesselOwner: 'Test Owner',
            vesselOperator: 'Test Operator',
            length: 300,
            beam: 40,
            draft: 15,
            vesselTypeId: 1
        };
        // @ts-ignore
        mockUseVesselRecordList.vesselRecords = [mockRecord];

        renderPage();

        // Open edit dialog by clicking a row
        const vesselRow = screen.getByTestId('vessel-row-9234567');
        fireEvent.click(vesselRow);

        // Verify dialog is open with vessel record
        expect(screen.getByTestId('vessel-record-form-dialog')).toBeInTheDocument();
        expect(screen.getByTestId('editing-vessel')).toHaveTextContent('Test Vessel');

        // Close the dialog
        const closeButton = screen.getByTestId('close-dialog-btn');
        fireEvent.click(closeButton);

        // Dialog should be closed (selectedVesselRecord is reset)
        expect(screen.queryByTestId('vessel-record-form-dialog')).not.toBeInTheDocument();
    });

    it('should not reset selected vessel record when dialog remains open', () => {
        const mockRecord = {
            imoNumber: '9234567',
            name: 'Test Vessel',
            vesselOwner: 'Test Owner',
            vesselOperator: 'Test Operator',
            length: 300,
            beam: 40,
            draft: 15,
            vesselTypeId: 1
        };
        // @ts-ignore
        mockUseVesselRecordList.vesselRecords = [mockRecord];

        renderPage();

        // Open edit dialog by clicking a row
        const vesselRow = screen.getByTestId('vessel-row-9234567');
        fireEvent.click(vesselRow);

        // Verify dialog is open with vessel record
        expect(screen.getByTestId('vessel-record-form-dialog')).toBeInTheDocument();
        expect(screen.getByTestId('editing-vessel')).toHaveTextContent('Test Vessel');

        // Call onOpenChange with true (keeps dialog open)
        const keepOpenButton = screen.getByTestId('keep-open-btn');
        fireEvent.click(keepOpenButton);

        // Dialog should still be open and vessel record should still be set
        expect(screen.getByTestId('vessel-record-form-dialog')).toBeInTheDocument();
        expect(screen.getByTestId('editing-vessel')).toHaveTextContent('Test Vessel');
    });

    it('should handle search query changes', () => {
        const mockSetSearchQuery = vi.fn();
        mockUseVesselRecordList.setSearchQuery = mockSetSearchQuery;
        mockUseVesselRecordList.searchQuery = '';

        renderPage();

        const searchInput = screen.getByTestId('search-input');
        fireEvent.change(searchInput, { target: { value: 'Test Vessel' } });

        expect(mockSetSearchQuery).toHaveBeenCalledWith('Test Vessel');
    });

    it('should maintain search query value in input', () => {
        mockUseVesselRecordList.searchQuery = 'Test Search';

        renderPage();

        const searchInput = screen.getByTestId('search-input') as HTMLInputElement;
        expect(searchInput.value).toBe('Test Search');
    });
});
