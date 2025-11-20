import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useVesselTypeForm } from './useVesselTypeForm';
import { createQueryWrapper } from '@/test/test-utils';

// Mocks para os use cases
const mockCreateUseCase = { execute: vi.fn() };
const mockUpdateUseCase = { execute: vi.fn() };

vi.mock('@/infrastructure/vessel-type/di/vesselTypeContainer', () => ({
  vesselTypeContainer: {
    createVesselTypeUseCase: () => mockCreateUseCase,
    updateVesselTypeUseCase: () => mockUpdateUseCase,
  },
}));

// Expor handlers mock para que os testes possam espiar chamadas
const mockHandleSuccess = vi.fn();
const mockHandleError = vi.fn();
vi.mock('@/presentation/hooks/useEntityMutationHandlers', () => ({
  useEntityMutationHandlers: () => ({
    handleSuccess: mockHandleSuccess,
    handleError: mockHandleError,
  }),
}));

describe('useVesselTypeForm (SUT = Classe)', () => {
  beforeEach(() => vi.clearAllMocks());

  type VesselTypeForTest = {
    id: string;
    name: string;
    description: string;
    capacity: number;
    length: number;
    beam: number;
    draft: number;
    maxNumberOfRows: number;
    maxNumberOfBays: number;
    maxNumberOfTiers: number;
  };

  const initialProps: { vesselType: VesselTypeForTest | null } = { vesselType: null };

  const sampleVesselType: VesselTypeForTest = {
    id: '10',
    name: 'Test Type',
    description: 'Desc',
    capacity: 100,
    length: 200,
    beam: 50,
    draft: 20,
    maxNumberOfRows: 2,
    maxNumberOfBays: 5,
    maxNumberOfTiers: 10,
  };

  it('deve iniciar em modo criação (isEditing false) com valores default', () => {
    const { result } = renderHook(() => useVesselTypeForm({}), { wrapper: createQueryWrapper() });

    expect(result.current.isEditing).toBe(false);
    expect(result.current.form.getValues()).toEqual({
      name: '',
      description: '',
      capacity: 0,
      length: 0,
      beam: 0,
      draft: 0,
      maxNumberOfRows: 0,
      maxNumberOfBays: 0,
      maxNumberOfTiers: 0,
    });
  });

  it('deve carregar dados quando vesselType é passado (modo edição)', async () => {
    const { result, rerender } = renderHook(
      ({ vesselType }: any) => useVesselTypeForm({ vesselType }),
      { wrapper: createQueryWrapper(), initialProps }
    );

    // Rerender com o vesselType para simular abertura do diálogo com entidade
    await act(async () => {
      rerender({ vesselType: sampleVesselType });
    });

    expect(result.current.isEditing).toBe(true);
    const vals = result.current.form.getValues();
    expect(vals.name).toBe(sampleVesselType.name);
    expect(vals.description).toBe(sampleVesselType.description);
    expect(vals.capacity).toBe(sampleVesselType.capacity);
  });

  it('deve chamar create use case ao submeter novo vessel type', async () => {
    mockCreateUseCase.execute.mockResolvedValue({});

    const { result } = renderHook(() => useVesselTypeForm({}), { wrapper: createQueryWrapper() });

    // Preencher form com dados válidos
    act(() => {
      result.current.form.setValue('name', 'New');
      result.current.form.setValue('description', 'D');
      result.current.form.setValue('capacity', 10);
      result.current.form.setValue('length', 10);
      result.current.form.setValue('beam', 5);
      result.current.form.setValue('draft', 2);
      // Valores que satisfazem as restrições de validação:
      // beam < length, draft < beam/2 e capacity <= rows * bays * tiers
      result.current.form.setValue('maxNumberOfRows', 2);
      result.current.form.setValue('maxNumberOfBays', 5);
      result.current.form.setValue('maxNumberOfTiers', 1);
    });

    await act(async () => {
      // disparar o handleSubmit (validação e mutation)
      await result.current.handleSubmit();
    });

    expect(mockCreateUseCase.execute).toHaveBeenCalled();
  });

  it('deve chamar update use case ao submeter edição', async () => {
    mockUpdateUseCase.execute.mockResolvedValue({});

    const { result, rerender } = renderHook(
      ({ vesselType }: any) => useVesselTypeForm({ vesselType }),
      { wrapper: createQueryWrapper(), initialProps }
    );

    await act(async () => {
      rerender({ vesselType: sampleVesselType });
    });

    // alterar um valor para ter algo a submeter
    act(() => result.current.form.setValue('description', 'Updated'));

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockUpdateUseCase.execute).toHaveBeenCalled();
  });

  // === NOVOS TESTES (ALTA PRIORIDADE) ===
  it('deve chamar handleError quando create falha', async () => {
    mockCreateUseCase.execute.mockRejectedValue({ response: { data: { message: 'Already exists' } } });

    const { result } = renderHook(() => useVesselTypeForm({}), { wrapper: createQueryWrapper() });

    act(() => {
      result.current.form.setValue('name', 'New');
      result.current.form.setValue('description', 'D');
      result.current.form.setValue('capacity', 10);
      result.current.form.setValue('length', 10);
      result.current.form.setValue('beam', 5);
      result.current.form.setValue('draft', 2);
      result.current.form.setValue('maxNumberOfRows', 2);
      result.current.form.setValue('maxNumberOfBays', 5);
      result.current.form.setValue('maxNumberOfTiers', 1);
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockHandleError).toHaveBeenCalled();
  });

  it('deve refletir isSubmitting enquanto mutation estiver pendente e chamar handleSuccess depois', async () => {
    // Promise controlada
    let resolvePromise: any;
    const pending = new Promise((res) => { resolvePromise = res; });
    mockCreateUseCase.execute.mockReturnValue(pending);

    const { result } = renderHook(() => useVesselTypeForm({}), { wrapper: createQueryWrapper() });

    act(() => {
      result.current.form.setValue('name', 'New');
      result.current.form.setValue('description', 'D');
      result.current.form.setValue('capacity', 6);
      result.current.form.setValue('length', 10);
      result.current.form.setValue('beam', 4);
      result.current.form.setValue('draft', 1);
      result.current.form.setValue('maxNumberOfRows', 1);
      result.current.form.setValue('maxNumberOfBays', 2);
      result.current.form.setValue('maxNumberOfTiers', 3);
    });

    // iniciar submissão sem resolver ainda
    act(() => {
      result.current.handleSubmit();
    });

    // isSubmitting deve ser true enquanto a promise está pendente
    expect(result.current.isSubmitting).toBe(true);

    // resolver e aguardar os efeitos
    await act(async () => { resolvePromise({}); await pending; });

    expect(mockHandleSuccess).toHaveBeenCalled();
    expect(result.current.isSubmitting).toBe(false);
  });

  it('deve validar capacity contra rows*bays*tiers (limite aceita, +1 rejeita)', async () => {
    const { result } = renderHook(() => useVesselTypeForm({}), { wrapper: createQueryWrapper() });

    // limite exato -> deve passar
    act(() => {
      result.current.form.setValue('maxNumberOfRows', 2);
      result.current.form.setValue('maxNumberOfBays', 2);
      result.current.form.setValue('maxNumberOfTiers', 2);
      result.current.form.setValue('capacity', 8); // 2*2*2 = 8
      result.current.form.setValue('length', 10);
      result.current.form.setValue('beam', 4);
      result.current.form.setValue('draft', 1);
      result.current.form.setValue('name', 'N');
      result.current.form.setValue('description', 'D');
    });

    await act(async () => { await result.current.handleSubmit(); });
    expect(result.current.form.formState.errors.capacity).toBeUndefined();

    // agora exceder em 1 -> deve causar erro de validação
    act(() => {
      result.current.form.setValue('capacity', 9);
    });

    await act(async () => { await result.current.handleSubmit(); });
    expect(result.current.form.formState.errors.capacity).toBeDefined();
  });
});
