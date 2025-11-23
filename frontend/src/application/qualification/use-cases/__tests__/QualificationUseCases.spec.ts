import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GetQualificationByIdUseCase } from '../GetQualificationById';
import { CreateQualificationUseCase } from '../CreateQualification';
import { GetAllQualificationsUseCase } from '../GetAllQualifications';
import { UpdateQualificationUseCase } from '../UpdateQualification';
import type { IQualificationRepository } from '@/domain/qualification/repositories/IQualificationRepository';
import type { Qualification } from '@/domain/qualification/entities/Qualification';

function createRepositoryMock(): IQualificationRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
}

describe('Qualification use cases (class-level black-box tests)', () => {
  let repository: IQualificationRepository;
  let qualification: Qualification;

  beforeEach(() => {
    repository = createRepositoryMock();
    qualification = {
      id: 'qual-1',
      name: 'Signal Officer',
      code: 'SIG-01',
      description: 'Controls signaling equipment',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });

  it('throws when fetching a qualification without a valid id', async () => {
    const sut = new GetQualificationByIdUseCase(repository);
    await expect(sut.execute('')).rejects.toThrow('Valid Qualification ID is required');
    expect(repository.findById).not.toHaveBeenCalled();
  });

  it('returns a qualification when the repository resolves successfully', async () => {
    vi.mocked(repository.findById).mockResolvedValue(qualification);
    const sut = new GetQualificationByIdUseCase(repository);

    const result = await sut.execute('qual-1');

    expect(repository.findById).toHaveBeenCalledWith('qual-1');
    expect(result).toEqual(qualification);
  });

  it('creates a qualification using the repository contract', async () => {
    const dto = { name: 'Operator', code: 'OP-01', description: 'Equipment operator' };
    vi.mocked(repository.create).mockResolvedValue({ ...qualification, ...dto });
    const sut = new CreateQualificationUseCase(repository);

    const result = await sut.execute(dto);

    expect(repository.create).toHaveBeenCalledWith(dto);
    expect(result.name).toBe('Operator');
  });

  it('propagates error when repository fails to create', async () => {
    const dto = { name: 'Error Qual', code: 'ERR-01', description: 'Error' };
    const error = new Error('Duplicate code');
    vi.mocked(repository.create).mockRejectedValue(error);
    const sut = new CreateQualificationUseCase(repository);

    await expect(sut.execute(dto)).rejects.toThrow('Duplicate code');
  });

  it('returns the list of qualifications from the repository', async () => {
    vi.mocked(repository.findAll).mockResolvedValue([qualification]);
    const sut = new GetAllQualificationsUseCase(repository);

    const result = await sut.execute();

    expect(repository.findAll).toHaveBeenCalledTimes(1);
    expect(result).toEqual([qualification]);
  });

  it('updates a qualification when valid data is provided', async () => {
    const updatedQual = { ...qualification, name: 'Updated Name' };
    vi.mocked(repository.update).mockResolvedValue(updatedQual);
    const sut = new UpdateQualificationUseCase(repository);

    const result = await sut.execute(updatedQual);

    expect(repository.update).toHaveBeenCalledWith(updatedQual);
    expect(result).toEqual(updatedQual);
  });

  it('throws when updating a qualification without an id', async () => {
    const invalidQual = { ...qualification, id: '' };
    const sut = new UpdateQualificationUseCase(repository);

    await expect(sut.execute(invalidQual)).rejects.toThrow('Qualification ID is required for update');
    expect(repository.update).not.toHaveBeenCalled();
  });
});
