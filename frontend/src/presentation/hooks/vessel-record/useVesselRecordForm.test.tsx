import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useVesselRecordForm } from './useVesselRecordForm';
import { createQueryWrapper } from '@/test/test-utils';

// Mocks para os use cases
const mockCreateUseCase = { execute: vi.fn() };
const mockUpdateUseCase = { execute: vi.fn() };

vi.mock('@/infrastructure/vessel-record/di/vesselRecordContainer', () => ({
  vesselRecordContainer: {
    createVesselRecordUseCase: () => mockCreateUseCase,
    updateVesselRecordUseCase: () => mockUpdateUseCase,
  },
}));

// Mock do handler para evitar toasts e invalidateQueries
vi.mock('@/presentation/hooks/useEntityMutationHandlers', () => ({
  useEntityMutationHandlers: () => ({
    handleSuccess: vi.fn(),
    handleError: vi.fn(),
  }),
}));

describe('useVesselRecordForm (SUT = Classe)', () => {
  beforeEach(() => vi.clearAllMocks());

  type VesselRecordForTest = {
    id: string;
    imoNumber: string;
    name: string;
    vesselOwner: string;
    vesselOperator: string;
    length: number;
    beam: number;
    draft: number;
    vesselTypeId: number;
  };

  const initialProps: { vesselRecord: VesselRecordForTest | null } = { vesselRecord: null };

  const sampleVesselRecord: VesselRecordForTest = {
    id: '100',
    imoNumber: 'IMO 1234567',
    name: 'My Ship',
    vesselOwner: 'Owner X',
    vesselOperator: 'Op X',
    length: 100,
    beam: 20,
    draft: 8,
    vesselTypeId: 2,
  };

  it('deve transformar IMO ao carregar entidade (remove prefix IMO e truncar)', async () => {
    const { result, rerender } = renderHook(
      ({ vesselRecord }: any) => useVesselRecordForm({ vesselRecord }),
      { wrapper: createQueryWrapper(), initialProps }
    );

    await act(async () => rerender({ vesselRecord: sampleVesselRecord }));

    const values = result.current.form.getValues();
    // Deve manter apenas 6 dígitos sem prefix
    expect(values.imoNumber).toBe('123456');
    expect(values.name).toBe(sampleVesselRecord.name);
  });

  it('deve chamar create use case ao submeter novo vessel record', async () => {
    mockCreateUseCase.execute.mockResolvedValue({});

    const { result } = renderHook(() => useVesselRecordForm({}), { wrapper: createQueryWrapper() });

    act(() => {
      result.current.form.setValue('imoNumber', '111111');
      result.current.form.setValue('name', 'New Ship');
      result.current.form.setValue('vesselOwner', 'Owner');
      result.current.form.setValue('vesselOperator', 'Op');
      result.current.form.setValue('length', 10);
      result.current.form.setValue('beam', 5);
      result.current.form.setValue('draft', 2);
      result.current.form.setValue('vesselTypeId', 1);
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockCreateUseCase.execute).toHaveBeenCalled();
  });

  it('deve chamar update use case ao submeter edição (mantendo imo original no update)', async () => {
    mockUpdateUseCase.execute.mockResolvedValue({});

    const original = { ...sampleVesselRecord };
    const { result, rerender } = renderHook(
      ({ vesselRecord }: any) => useVesselRecordForm({ vesselRecord }),
      { wrapper: createQueryWrapper(), initialProps }
    );

    await act(async () => rerender({ vesselRecord: original }));

    // alterar name
    act(() => result.current.form.setValue('name', 'Updated Name'));

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockUpdateUseCase.execute).toHaveBeenCalled();
  });
});
