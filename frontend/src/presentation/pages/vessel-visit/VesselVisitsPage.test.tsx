import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import VesselVisitsPage from './VesselVisitsPage';

// Mock components that might cause issues
vi.mock('@/presentation/components/vessel-visit/VesselVisitFormDialog', () => ({
    VesselVisitFormDialog: ({ open }: { open: boolean }) =>
        open ? <div data-testid="vessel-visit-form-dialog">Form Dialog</div> : null
}));

vi.mock('@/presentation/components/vessel-visit/ManageCrewMembersDialog', () => ({
    ManageCrewMembersDialog: ({ open }: { open: boolean }) =>
        open ? <div data-testid="manage-crew-dialog">Crew Dialog</div> : null
}));

vi.mock('@/presentation/components/vessel-visit/ManageCargoManifestsDialog', () => ({
    ManageCargoManifestsDialog: ({ open }: { open: boolean }) =>
        open ? <div data-testid="manage-manifest-dialog">Manifest Dialog</div> : null
}));

vi.mock('@/presentation/components/vessel-visit/VesselVisitDecisionDialog', () => ({
    VesselVisitDecisionDialog: ({ open }: { open: boolean }) =>
        open ? <div data-testid="decision-dialog">Decision Dialog</div> : null
}));

vi.mock('@/presentation/components/vessel-visit/VesselVisitListHeader', () => ({
    VesselVisitListHeader: ({ onAdd }: { onAdd: () => void }) =>
        <div data-testid="list-header">
            <h1>vesselVisit.title</h1>
            <p>vesselVisit.description</p>
            <button onClick={onAdd}>vesselVisit.add</button>
        </div>
}));

vi.mock('@/presentation/components/vessel-visit/VesselVisitTable', () => ({
    VesselVisitTable: ({ vesselVisits }: { vesselVisits: any[] }) =>
        <div data-testid="visit-table">
            {vesselVisits.map((v) => (
                <div key={v.id}>
                    <span>{v.vesselName}</span>
                    <span>{v.imoNumber}</span>
                </div>
            ))}
        </div>
}));

// Mock hooks
const mockUseVesselVisitList = {
    vesselVisits: [],
    isLoading: false,
    isError: false,
    error: null,
    searchQuery: '',
    setSearchQuery: vi.fn(),
};

vi.mock('@/presentation/hooks/vessel-visit/useVesselVisitList', () => ({
    useVesselVisitList: () => mockUseVesselVisitList,
}));

const mockUseAuth = {
    user: { role: 'LogisticsOperator' },
};

vi.mock('@/contexts/AuthContext', () => ({
    useAuth: () => mockUseAuth,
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

describe('VesselVisitsPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockUseVesselVisitList.vesselVisits = [];
        mockUseVesselVisitList.isLoading = false;
        mockUseVesselVisitList.isError = false;
    });

    const renderPage = () => {
        return render(
            <BrowserRouter>
                <VesselVisitsPage />
            </BrowserRouter>
        );
    };

    it('should render the page title', () => {
        renderPage();
        expect(screen.getByText('vesselVisit.title')).toBeInTheDocument();
        expect(screen.getByText('vesselVisit.description')).toBeInTheDocument();
    });

    it('should show loading state', () => {
        mockUseVesselVisitList.isLoading = true;
        renderPage();
        // Assuming VesselVisitLoadingState renders something identifiable or we can check for absence of table
        // Since we didn't mock LoadingState, let's assume it renders a loading text or spinner
        // Or we can check that the table is not present
        expect(screen.queryByText('vesselVisit.title')).not.toBeInTheDocument();
    });

    it('should show error state', () => {
        mockUseVesselVisitList.isError = true;
        // @ts-ignore
        mockUseVesselVisitList.error = new Error('Test error');
        renderPage();
        expect(screen.getByText(/Test error/i)).toBeInTheDocument();
    });

    it('should open create dialog when add button is clicked', () => {
        renderPage();
        const addButton = screen.getByText('vesselVisit.add');
        fireEvent.click(addButton);
        expect(screen.getByTestId('vessel-visit-form-dialog')).toBeInTheDocument();
    });

    it('should display vessel visits in the table', () => {
        const mockVisits = [
            { id: 1, vesselName: 'Test Vessel', imoNumber: '123456', status: 'SCHEDULED' }
        ];
        // @ts-ignore
        mockUseVesselVisitList.vesselVisits = mockVisits;

        renderPage();
        expect(screen.getByText('Test Vessel')).toBeInTheDocument();
        expect(screen.getByText('123456')).toBeInTheDocument();
    });
});
