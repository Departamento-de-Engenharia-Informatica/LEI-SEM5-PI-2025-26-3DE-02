import {
  QualificationApiRepository,
  GetQualificationByIdUseCase,
  GetAllQualificationsUseCase,
  CreateQualificationUseCase,
  UpdateQualificationUseCase
} from '@/modules/qualification';

// Singleton instances
const qualificationRepository = new QualificationApiRepository();

// Use case factories
export const qualificationContainer = {
  getAllQualificationsUseCase: () => new GetAllQualificationsUseCase(qualificationRepository),
  createQualificationUseCase: () => new CreateQualificationUseCase(qualificationRepository),
  updateQualificationUseCase: () => new UpdateQualificationUseCase(qualificationRepository),
  getQualificationByIdUseCase: () => new GetQualificationByIdUseCase(qualificationRepository),
};

