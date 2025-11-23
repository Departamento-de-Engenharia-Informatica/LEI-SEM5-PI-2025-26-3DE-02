import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DeactivateStaffMemberUseCase } from '../DeactivateStaffMember';
import { ActivateStaffMemberUseCase } from '../ActivateStaffMember';
import { GetAllStaffMembersUseCase } from '../GetAllStaffMembers';
import { GetStaffMemberByIdUseCase } from '../GetStaffMemberById';
import { CreateStaffMemberUseCase } from '../CreateStaffMember';
import { UpdateStaffMemberUseCase } from '../UpdateStaffMember';
import type { IStaffMemberRepository } from '@/domain/staff-member/repositories/IStaffMemberRepository';
import type { StaffMember } from '@/domain/staff-member/entities/StaffMember';

function createRepositoryMock(): IStaffMemberRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deactivate: vi.fn(),
    activate: vi.fn(),
  };
}

describe('Staff member use cases (class-level black-box tests)', () => {
  let repository: IStaffMemberRepository;

  beforeEach(() => {
    repository = createRepositoryMock();
  });

  it('deactivates a staff member when a valid id is provided', async () => {
    const sut = new DeactivateStaffMemberUseCase(repository);
    await sut.execute('abc-123');
    expect(repository.deactivate).toHaveBeenCalledWith('abc-123');
  });

  it('throws when trying to deactivate without a valid id', async () => {
    const sut = new DeactivateStaffMemberUseCase(repository);
    await expect(sut.execute('')).rejects.toThrow('Valid Staff Member ID is required');
    expect(repository.deactivate).not.toHaveBeenCalled();
  });

  it('activates a staff member with a valid id', async () => {
    const sut = new ActivateStaffMemberUseCase(repository);
    await sut.execute('active-1');
    expect(repository.activate).toHaveBeenCalledWith('active-1');
  });

  it('throws when activating without a valid id', async () => {
    const sut = new ActivateStaffMemberUseCase(repository);
    await expect(sut.execute('   ')).rejects.toThrow('Valid Staff Member ID is required');
    expect(repository.activate).not.toHaveBeenCalled();
  });

  it('returns every staff member provided by the repository', async () => {
    const staffMembers: StaffMember[] = [
      {
        id: '1',
        shortName: 'Alice',
        email: 'alice@example.com',
        phone: '+100000000',
        qualifications: ['Operator'],
        daysOfWeek: [1, 3, 5],
        startHour: '08:00',
        endHour: '16:00',
        status: 'AVAILABLE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    vi.mocked(repository.findAll).mockResolvedValue(staffMembers);

    const sut = new GetAllStaffMembersUseCase(repository);
    const result = await sut.execute();

    expect(repository.findAll).toHaveBeenCalledTimes(1);
    expect(result).toEqual(staffMembers);
  });

  it('propagates error when repository fails to fetch all', async () => {
    const error = new Error('Network error');
    vi.mocked(repository.findAll).mockRejectedValue(error);
    const sut = new GetAllStaffMembersUseCase(repository);

    await expect(sut.execute()).rejects.toThrow('Network error');
  });

  it('fetches a staff member by id', async () => {
    const staffMember: StaffMember = {
      id: '1',
      shortName: 'Alice',
      email: 'alice@example.com',
      phone: '+100000000',
      qualifications: ['Operator'],
      daysOfWeek: [1, 3, 5],
      startHour: '08:00',
      endHour: '16:00',
      status: 'AVAILABLE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    vi.mocked(repository.findById).mockResolvedValue(staffMember);
    const sut = new GetStaffMemberByIdUseCase(repository);

    const result = await sut.execute('1');

    expect(repository.findById).toHaveBeenCalledWith('1');
    expect(result).toEqual(staffMember);
  });

  it('throws when fetching a staff member without a valid id', async () => {
    const sut = new GetStaffMemberByIdUseCase(repository);
    await expect(sut.execute('')).rejects.toThrow('Valid Staff Member ID is required');
    expect(repository.findById).not.toHaveBeenCalled();
  });

  it('creates a staff member', async () => {
    const dto = {
      id: '1',
      shortName: 'Bob',
      email: 'bob@example.com',
      phone: '+100000001',
      qualifications: ['Driver'],
      daysOfWeek: [2, 4],
      startHour: '09:00',
      endHour: '17:00',
    };
    const createdStaffMember = {
      ...dto,
      status: 'AVAILABLE' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    vi.mocked(repository.create).mockResolvedValue(createdStaffMember);
    const sut = new CreateStaffMemberUseCase(repository);

    const result = await sut.execute(dto);

    expect(repository.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(createdStaffMember);
  });

  it('updates a staff member', async () => {
    const staffMember: StaffMember = {
      id: '1',
      shortName: 'Alice Updated',
      email: 'alice@example.com',
      phone: '+100000000',
      qualifications: ['Operator'],
      daysOfWeek: [1, 3, 5],
      startHour: '08:00',
      endHour: '16:00',
      status: 'AVAILABLE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    vi.mocked(repository.update).mockResolvedValue(staffMember);
    const sut = new UpdateStaffMemberUseCase(repository);

    const result = await sut.execute(staffMember);

    expect(repository.update).toHaveBeenCalledWith(staffMember);
    expect(result).toEqual(staffMember);
  });

  it('throws when updating a staff member without an id', async () => {
    const staffMember = {
      id: '',
      shortName: 'Invalid',
    } as StaffMember;
    const sut = new UpdateStaffMemberUseCase(repository);

    await expect(sut.execute(staffMember)).rejects.toThrow('Staff Member ID is required for update');
    expect(repository.update).not.toHaveBeenCalled();
  });
});
