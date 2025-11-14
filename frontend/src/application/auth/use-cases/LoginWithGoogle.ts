import { IAuthRepository } from '@/domain/auth/repositories/IAuthRepository';

export class LoginWithGoogleUseCase {
  constructor(private repository: IAuthRepository) {}

  execute(): void {
    this.repository.loginWithGoogle();
  }
}
