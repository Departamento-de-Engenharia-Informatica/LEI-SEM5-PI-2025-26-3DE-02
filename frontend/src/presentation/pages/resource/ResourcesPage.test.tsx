import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ResourcesPage from './ResourcesPage';

// Mock hooks
const mockUseResourceList = {
    resources: [],
    isLoading: false,
    isError: false,
    error: null,
    searchQuery: '',
    setSearchQuery: vi.fn(),
};

// Mock components and hooks in a single mock
vi.mock('@/modules/resource', async (importOriginal) => {
    const actual: any = await importOriginal();
    return {
        ...actual,
        ResourceFormDialog: ({ open }: { open: boolean }) =>
            open ? <div data-testid="resource-form-dialog">Form Dialog</div> : null,
        ResourceLoadingState: () => <div data-testid="loading-state">Loading...</div>,
        ResourceErrorState: ({ error }: { error: Error }) => <div>Error: {error.message}</div>,
        ResourceListHeader: ({ onAdd }: { onAdd: () => void }) =>
            <div data-testid="list-header">
                <h1>resource.title</h1>
                <p>resource.description</p>
                <button onClick={onAdd}>resource.add</button>
            </div>,
        ResourceTable: ({ resources }: { resources: any[] }) =>
            <div data-testid="resource-table">
                {resources.map((r) => (
                    <div key={r.id}>
                        <span>{r.name}</span>
                        <span>{`resource.types.${r.type}`}</span>
                    </div>
                ))}
            </div>,
        useResourceList: () => mockUseResourceList,
    };
});

// Mock toast
vi.mock('@/presentation/hooks/use-toast', () => ({
    useToast: () => ({
        toast: vi.fn(),
    }),
}));

// Mock query client
vi.mock('@tanstack/react-query', async () => {
    const actual = await vi.importActual('@tanstack/react-query');
    return {
        ...actual,
        useQueryClient: () => ({
            invalidateQueries: vi.fn(),
        }),
        useMutation: () => ({
            mutate: vi.fn(),
            isPending: false,
        }),
    };
});

// Mock i18n
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => key,
    }),
}));

describe('ResourcesPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockUseResourceList.resources = [];
        mockUseResourceList.isLoading = false;
        mockUseResourceList.isError = false;
    });

    const renderPage = () => {
        return render(
            <BrowserRouter>
                <ResourcesPage />
            </BrowserRouter>
        );
    };

    it('should render the page title', () => {
        renderPage();
        expect(screen.getByText('resource.title')).toBeInTheDocument();
        expect(screen.getByText('resource.description')).toBeInTheDocument();
    });

    it('should show loading state', () => {
        mockUseResourceList.isLoading = true;
        renderPage();
        expect(screen.getByTestId('loading-state')).toBeInTheDocument();
    });

    it('should show error state', () => {
        mockUseResourceList.isError = true;
        // @ts-ignore
        mockUseResourceList.error = new Error('Test error');
        renderPage();
        expect(screen.getByText('Error: Test error')).toBeInTheDocument();
    });

    it('should open create dialog when add button is clicked', () => {
        renderPage();
        const addButton = screen.getByText('resource.add');
        fireEvent.click(addButton);
        expect(screen.getByTestId('resource-form-dialog')).toBeInTheDocument();
    });

    it('should display resources in the table', () => {
        const mockResources = [
            { id: 1, name: 'Crane 1', type: 'CRANE', status: 'AVAILABLE' }
        ];
        // @ts-ignore
        mockUseResourceList.resources = mockResources;

        renderPage();
        expect(screen.getByText('Crane 1')).toBeInTheDocument();
        expect(screen.getByText('resource.types.CRANE')).toBeInTheDocument();
    });
});
