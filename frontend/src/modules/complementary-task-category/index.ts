/**
 * Complementary Task Category Module - Public API
 * Export all public interfaces and components
 */

// Domain Layer - Entities
export type {
    ComplementaryTaskCategory,
    CreateComplementaryTaskCategoryData,
    UpdateComplementaryTaskCategoryData,
    CategoryType,
} from '@/domain/complementary-task-category/entities/ComplementaryTaskCategory';

export {
    CATEGORY_TYPE_LABELS,
    CATEGORY_TYPE_OPTIONS,
} from '@/domain/complementary-task-category/entities/ComplementaryTaskCategory';

// Domain Layer - Repositories
export type {
    IComplementaryTaskCategoryRepository,
    ComplementaryTaskCategoryQuery,
} from '@/domain/complementary-task-category/repositories/IComplementaryTaskCategoryRepository';

// Infrastructure Layer
export { ComplementaryTaskCategoryApiRepository } from '@/infrastructure/complementary-task-category/api/ComplementaryTaskCategoryApiRepository';
export { complementaryTaskCategoryRepository } from '@/infrastructure/complementary-task-category/di/complementaryTaskCategoryContainer';

// Presentation Layer - Hooks
export {
    useComplementaryTaskCategories,
    useComplementaryTaskCategory,
    useNextCategoryCode,
    useComplementaryTaskCategoryMutations,
} from '@/presentation/hooks/complementary-task-category/useComplementaryTaskCategories';

// Presentation Layer - Components
export { ComplementaryTaskCategoryDialog } from '@/presentation/components/complementary-task-category/ComplementaryTaskCategoryDialog';

// Presentation Layer - Pages
export { ComplementaryTaskCategoriesPage } from '@/presentation/pages/complementary-task-category/ComplementaryTaskCategoriesPage';

// Default export for the page
export { default } from '@/presentation/pages/complementary-task-category/ComplementaryTaskCategoriesPage';

