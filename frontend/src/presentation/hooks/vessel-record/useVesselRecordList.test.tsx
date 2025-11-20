import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useVesselRecordList } from './useVesselRecordList';
import { createQueryWrapper } from '@/test/test-utils';

// --- Mocks Específicos para este teste ---
const mockGetAllUseCase = { execute: vi.fn() };

vi.mock('@/infrastructure/vessel-record/di/vesselRecordContainer', () => ({
  vesselRecordContainer: {
    getAllVesselRecordsUseCase: () => mockGetAllUseCase,
  },
}));

describe('useVesselRecordList (SUT = Classe)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockVesselList = [
    { id: '1', name: 'Atlantic One', imoNumber: '123456', vesselOwner: 'Owner A', vesselOperator: 'Op A' },
    { id: '2', name: 'Pacific Two', imoNumber: '654321', vesselOwner: 'Owner B', vesselOperator: 'Op B' },
  ];

  it('deve retornar estado inicial de loading', () => {
    mockGetAllUseCase.execute.mockResolvedValue([]);
    const { result } = renderHook(() => useVesselRecordList(), { wrapper: createQueryWrapper() });

    expect(result.current.isLoading).toBe(true);
  });

  it('deve carregar dados com sucesso', async () => {
    mockGetAllUseCase.execute.mockResolvedValue(mockVesselList);
    const { result } = renderHook(() => useVesselRecordList(), { wrapper: createQueryWrapper() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.vesselRecords).toEqual(mockVesselList);
    expect(result.current.allVesselRecords).toEqual(mockVesselList);
  });

  it('deve filtrar a lista corretamente (Case Insensitive)', async () => {
    mockGetAllUseCase.execute.mockResolvedValue(mockVesselList);
    const { result } = renderHook(() => useVesselRecordList(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    // Ação: Filtrar por "pacific"
    act(() => {
      result.current.setSearchQuery('pacific');
    });

    // Assert: Apenas Pacific Two deve sobrar
    expect(result.current.vesselRecords).toHaveLength(1);
    expect(result.current.vesselRecords[0].name).toBe('Pacific Two');

    // Assert: A lista original mantém-se intacta na memória
    expect(result.current.allVesselRecords).toHaveLength(2);
  });

  it('deve chamar getAll novamente quando refetch é invocado', async () => {
    mockGetAllUseCase.execute.mockResolvedValue(mockVesselList);
    const { result } = renderHook(() => useVesselRecordList(), { wrapper: createQueryWrapper() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    // refetch deve chamar novamente o use case
    mockGetAllUseCase.execute.mockResolvedValueOnce([]);
    await act(async () => {
      await result.current.refetch();
    });

    expect(mockGetAllUseCase.execute).toHaveBeenCalled();
  });
});
