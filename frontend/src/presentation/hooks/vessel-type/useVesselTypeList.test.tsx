import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useVesselTypeList } from './useVesselTypeList';
import { createQueryWrapper } from '@/test/test-utils';

// --- Mocks Específicos para este teste ---
const mockGetAllUseCase = { execute: vi.fn() };

vi.mock('@/infrastructure/vessel-type/di/vesselTypeContainer', () => ({
  vesselTypeContainer: {
    getAllVesselTypesUseCase: () => mockGetAllUseCase,
  },
}));

describe('useVesselTypeList (SUT = Classe)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockVesselList = [
    { id: '1', name: 'Panamax', description: 'Standard', capacity: 5000 },
    { id: '2', name: 'Suezmax', description: 'Large', capacity: 10000 },
  ];

  it('deve retornar estado inicial de loading', () => {
    mockGetAllUseCase.execute.mockResolvedValue([]);
    const { result } = renderHook(() => useVesselTypeList(), { wrapper: createQueryWrapper() });

    expect(result.current.isLoading).toBe(true);
  });

  it('deve carregar dados com sucesso', async () => {
    mockGetAllUseCase.execute.mockResolvedValue(mockVesselList);
    const { result } = renderHook(() => useVesselTypeList(), { wrapper: createQueryWrapper() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.vesselTypes).toEqual(mockVesselList);
    expect(result.current.allVesselTypes).toEqual(mockVesselList);
  });

  it('deve filtrar a lista corretamente (Case Insensitive)', async () => {
    mockGetAllUseCase.execute.mockResolvedValue(mockVesselList);
    const { result } = renderHook(() => useVesselTypeList(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    // Ação: Filtrar por "suez"
    act(() => {
      result.current.setSearchQuery('suez');
    });

    // Assert: Apenas Suezmax deve sobrar
    expect(result.current.vesselTypes).toHaveLength(1);
    expect(result.current.vesselTypes[0].name).toBe('Suezmax');

    // Assert: A lista original mantém-se intacta na memória
    expect(result.current.allVesselTypes).toHaveLength(2);
  });

  it('deve chamar getAll novamente quando refetch é invocado', async () => {
    mockGetAllUseCase.execute.mockResolvedValue(mockVesselList);
    const { result } = renderHook(() => useVesselTypeList(), { wrapper: createQueryWrapper() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    // refetch deve chamar novamente o use case
    mockGetAllUseCase.execute.mockResolvedValueOnce([]);
    await act(async () => {
      await result.current.refetch();
    });

    expect(mockGetAllUseCase.execute).toHaveBeenCalled();
  });
});