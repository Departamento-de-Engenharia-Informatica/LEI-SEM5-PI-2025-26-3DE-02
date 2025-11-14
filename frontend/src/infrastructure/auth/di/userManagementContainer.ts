import { UserManagementApiRepository } from '../api/UserManagementApiRepository';
import { GetAllUsersUseCase } from '@/application/auth/use-cases/GetAllUsers';
import { GetUserByIdUseCase } from '@/application/auth/use-cases/GetUserById';
import { CreateUserUseCase } from '@/application/auth/use-cases/CreateUser';
import { UpdateUserRoleUseCase } from '@/application/auth/use-cases/UpdateUserRole';
import { DeleteUserUseCase } from '@/application/auth/use-cases/DeleteUser';
import { CancelActivation } from '@/application/auth/use-cases/CancelActivation';

class UserManagementContainer {
  private readonly repository: UserManagementApiRepository;

  constructor() {
    this.repository = new UserManagementApiRepository();
  }

  getAllUsersUseCase(): GetAllUsersUseCase {
    return new GetAllUsersUseCase(this.repository);
  }

  getUserByIdUseCase(): GetUserByIdUseCase {
    return new GetUserByIdUseCase(this.repository);
  }

  createUserUseCase(): CreateUserUseCase {
    return new CreateUserUseCase(this.repository);
  }

  updateUserRoleUseCase(): UpdateUserRoleUseCase {
    return new UpdateUserRoleUseCase(this.repository);
  }

  deleteUserUseCase(): DeleteUserUseCase {
    return new DeleteUserUseCase(this.repository);
  }

  cancelActivationUseCase(): CancelActivation {
    return new CancelActivation(this.repository);
  }
}

export const userManagementContainer = new UserManagementContainer();
