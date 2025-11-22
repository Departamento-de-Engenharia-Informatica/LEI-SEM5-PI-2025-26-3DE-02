import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LoginWithGoogleUseCase } from './LoginWithGoogle';
import { LogoutUseCase } from './Logout';
import { CreateUserUseCase } from './CreateUser';
import { GetAllUsersUseCase } from './GetAllUsers';
import { IAuthRepository } from '@/domain/auth/repositories/IAuthRepository';
import { IUserManagementRepository } from '@/domain/auth/repositories/IUserManagementRepository';

describe('Auth Use Cases (SUT = class - functional black-box)', () => {
    let mockAuthRepository: IAuthRepository;
    let mockUserManagementRepository: IUserManagementRepository;

    beforeEach(() => {
        mockAuthRepository = {
            loginWithGoogle: vi.fn(),
            logout: vi.fn(),
            refreshToken: vi.fn(),
            revokeAllTokens: vi.fn(),
        };

        mockUserManagementRepository = {
            createUser: vi.fn(),
            updateUserRole: vi.fn(),
            cancelActivation: vi.fn(),
            deleteUser: vi.fn(),
            getAllUsers: vi.fn(),
            getUserById: vi.fn(),
        };
    });

    describe('LoginWithGoogleUseCase', () => {
        it('should call repository loginWithGoogle', () => {
            const useCase = new LoginWithGoogleUseCase(mockAuthRepository);
            useCase.execute();
            expect(mockAuthRepository.loginWithGoogle).toHaveBeenCalled();
        });
    });

    describe('LogoutUseCase', () => {
        it('should call repository logout with correct request', async () => {
            const useCase = new LogoutUseCase(mockAuthRepository);
            const request = { refreshToken: 'test-token' };
            await useCase.execute(request);
            expect(mockAuthRepository.logout).toHaveBeenCalledWith(request);
        });
    });

    describe('CreateUserUseCase', () => {
        it('should call repository createUser with correct request', async () => {
            const useCase = new CreateUserUseCase(mockUserManagementRepository);
            const request = { email: 'test@example.com', name: 'Test User', role: 'Administrator' as const };
            const expectedUser = { id: '1', ...request, isActive: true, createdAt: new Date().toISOString() };

            // @ts-ignore
            mockUserManagementRepository.createUser.mockResolvedValue(expectedUser);

            const result = await useCase.execute(request);
            expect(mockUserManagementRepository.createUser).toHaveBeenCalledWith(request);
            expect(result).toEqual(expectedUser);
        });
    });

    describe('GetAllUsersUseCase', () => {
        it('should call repository getAllUsers', async () => {
            const useCase = new GetAllUsersUseCase(mockUserManagementRepository);
            const expectedUsers = [{ id: '1', email: 'test@example.com', name: 'Test User', role: 'Administrator', isActive: true, createdAt: new Date().toISOString() }];

            // @ts-ignore
            mockUserManagementRepository.getAllUsers.mockResolvedValue(expectedUsers);

            const result = await useCase.execute();
            expect(mockUserManagementRepository.getAllUsers).toHaveBeenCalled();
            expect(result).toEqual(expectedUsers);
        });
    });
});
