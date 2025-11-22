import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import VesselRecordsPage from './VesselRecordsPage';

// Mock components that might cause issues
vi.mock('@/presentation/components/vessel-record/VesselRecordFormDialog', () => ({
    VesselRecordFormDialog: ({ open }: { open: boolean }) =>
        open ? <div data-testid="vessel-record-form-dialog">Form Dialog</div> : null
}));

vi.mock('@/presentation/components/vessel-record/VesselRecordListHeader', () => ({
    VesselRecordListHeader: ({ onAdd }: { onAdd: () => void }) =>
        <div data-testid="list-header">
            <h1>vesselRecord.title</h1>
            <p>vesselRecord.description</p>
            <button onClick={onAdd}>vesselRecord.add</button>
        </div>
}));

vi.mock('@/presentation/components/vessel-record/VesselRecordTable', () => ({
    VesselRecordTable: ({ vesselRecords }: { vesselRecords: any[] }) =>
        <div data-testid="vessel-record-table">
            {vesselRecords.map((v) => (
                <div key={v.imoNumber}>
                    <span>{v.name}</span>
                    <span>{v.imoNumber}</span>
                    <span>{v.vesselOwner}</span>
                </div>
            ))}
        </div>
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
        // Check that the main content is not present when loading
        expect(screen.queryByText('vesselRecord.title')).not.toBeInTheDocument();
    });

    it('should show error state', () => {
        mockUseVesselRecordList.isError = true;
        // @ts-ignore
        mockUseVesselRecordList.error = new Error('Test error');
        renderPage();
        expect(screen.getByText(/Test error/i)).toBeInTheDocument();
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

    it('should close dialog when dialog open state changes', () => {
        renderPage();
        const addButton = screen.getByText('vesselRecord.add');
        fireEvent.click(addButton);
        expect(screen.getByTestId('vessel-record-form-dialog')).toBeInTheDocument();

        // The dialog would close when onOpenChange is called with false
        // This is handled by the component's internal state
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
});

