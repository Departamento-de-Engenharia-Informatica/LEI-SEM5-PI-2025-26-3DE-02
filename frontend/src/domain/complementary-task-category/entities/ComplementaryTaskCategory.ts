export type CategoryType = 'SafetyAndSecurity' | 'Maintenance' | 'CleaningAndHousekeeping' | 'Other';

export interface ComplementaryTaskCategory {
    id: string;
    code: string;
    name: string;
    description: string;
    defaultDurationMinutes?: number;
    expectedImpact?: string;
    categoryType: CategoryType;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateComplementaryTaskCategoryData {
    code: string;
    name: string;
    description: string;
    categoryType: CategoryType;
    defaultDurationMinutes?: number;
    expectedImpact?: string;
}

export interface UpdateComplementaryTaskCategoryData {
    name?: string;
    description?: string;
    categoryType?: CategoryType;
    defaultDurationMinutes?: number | null;
    expectedImpact?: string | null;
    isActive?: boolean;
}

export const CATEGORY_TYPE_LABELS: Record<CategoryType, string> = {
    SafetyAndSecurity: 'Safety & Security',
    Maintenance: 'Maintenance',
    CleaningAndHousekeeping: 'Cleaning & Housekeeping',
    Other: 'Other'
};

export const CATEGORY_TYPE_OPTIONS: { value: CategoryType; label: string }[] = [
    { value: 'SafetyAndSecurity', label: 'Safety & Security' },
    { value: 'Maintenance', label: 'Maintenance' },
    { value: 'CleaningAndHousekeeping', label: 'Cleaning & Housekeeping' },
    { value: 'Other', label: 'Other' }
];

