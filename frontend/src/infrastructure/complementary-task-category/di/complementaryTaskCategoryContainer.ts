import { ComplementaryTaskCategoryApiRepository } from '../api/ComplementaryTaskCategoryApiRepository';
import { IComplementaryTaskCategoryRepository } from '@/domain/complementary-task-category/repositories/IComplementaryTaskCategoryRepository';

export const complementaryTaskCategoryRepository: IComplementaryTaskCategoryRepository = new ComplementaryTaskCategoryApiRepository();

