export type TaskCompletionStatus = 'Ongoing' | 'Completed' | 'Cancelled';

export interface ComplementaryTask {
    id: string;
    categoryId: string;
    vveId: string;
    responsibleTeam: string;
    startTime: Date;
    endTime?: Date;
    completionStatus: TaskCompletionStatus;
    impactsOperations: boolean;
    notes?: string;
    createdByUserId: string;
    createdByName: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateComplementaryTaskData {
    categoryId: string;
    vveId: string;
    responsibleTeam: string;
    startTime: string;
    endTime?: string;
    impactsOperations: boolean;
    notes?: string;
    createdByUserId: string;
    createdByName: string;
}

export interface UpdateComplementaryTaskData {
    responsibleTeam?: string;
    startTime?: string;
    endTime?: string;
    completionStatus?: TaskCompletionStatus;
    impactsOperations?: boolean;
    notes?: string;
}

export interface ComplementaryTaskFilters {
    vveId?: string;
    completionStatus?: TaskCompletionStatus;
    fromDate?: string;
    toDate?: string;
    impactsOperations?: boolean;
    vesselIdentifier?: string;
}

export const STATUS_OPTIONS: { value: TaskCompletionStatus; label: string }[] = [
    { value: 'Ongoing', label: 'Ongoing' },
    { value: 'Completed', label: 'Completed' },
    { value: 'Cancelled', label: 'Cancelled' }
];

export const STATUS_LABELS: Record<TaskCompletionStatus, string> = {
    Ongoing: 'Ongoing',
    Completed: 'Completed',
    Cancelled: 'Cancelled'
};

export const STATUS_COLORS: Record<TaskCompletionStatus, string> = {
    Ongoing: 'bg-blue-100 text-blue-800',
    Completed: 'bg-green-100 text-green-800',
    Cancelled: 'bg-gray-100 text-gray-800'
};

