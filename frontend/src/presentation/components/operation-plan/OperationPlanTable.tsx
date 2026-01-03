import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/presentation/components/ui/table';
import { Badge } from '@/presentation/components/ui/badge';
import {
    OperationPlan,
    OperationPlanStatus,
    getPlanStartTime,
    getPlanEndTime,
    getPlanVessels,
    getPlanDocks,
} from '@/domain/operation-plan/entities/OperationPlan';
import { format } from 'date-fns';
import { ChevronDown, ChevronUp, ArrowUpDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SortField, SortOrder } from '@/presentation/hooks/operation-plan/useOperationPlanList';

interface OperationPlanTableProps {
    plans: OperationPlan[];
    sortBy: SortField;
    sortOrder: SortOrder;
    onSort: (field: SortField) => void;
    onRowClick: (plan: OperationPlan) => void;
}

const statusColors: Record<string, string> = {
    [OperationPlanStatus.Draft]: 'bg-yellow-500',
    [OperationPlanStatus.Approved]: 'bg-blue-500',
    [OperationPlanStatus.InProgress]: 'bg-purple-500',
    [OperationPlanStatus.Completed]: 'bg-green-500',
    [OperationPlanStatus.Cancelled]: 'bg-gray-500',
};

export function OperationPlanTable({
    plans,
    sortBy,
    sortOrder,
    onSort,
    onRowClick,
}: OperationPlanTableProps) {
    const { t } = useTranslation();

    const SortIcon = ({ field }: { field: SortField }) => {
        if (sortBy !== field) {
            return <ArrowUpDown className="ml-1 h-3 w-3 opacity-50" />;
        }
        return sortOrder === 'asc' ? (
            <ChevronUp className="ml-1 h-3 w-3" />
        ) : (
            <ChevronDown className="ml-1 h-3 w-3" />
        );
    };

    const SortableHeader = ({
        field,
        children,
    }: {
        field: SortField;
        children: React.ReactNode;
    }) => (
        <TableHead
            className="cursor-pointer hover:bg-muted/50 select-none"
            onClick={() => onSort(field)}
        >
            <div className="flex items-center">
                {children}
                <SortIcon field={field} />
            </div>
        </TableHead>
    );

    if (plans.length === 0) {
        return (
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <SortableHeader field="targetDate">
                                {t('operationPlan.table.targetDate')}
                            </SortableHeader>
                            <TableHead>{t('operationPlan.table.vessels')}</TableHead>
                            <TableHead>{t('operationPlan.table.docks')}</TableHead>
                            <TableHead>{t('operationPlan.table.timeWindow')}</TableHead>
                            <SortableHeader field="status">
                                {t('operationPlan.table.status')}
                            </SortableHeader>
                            <SortableHeader field="algorithm">
                                {t('operationPlan.table.algorithm')}
                            </SortableHeader>
                            <TableHead>{t('operationPlan.table.tasks')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow>
                            <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                                {t('operationPlan.noRecords')}
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </div>
        );
    }

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <SortableHeader field="targetDate">
                            {t('operationPlan.table.targetDate')}
                        </SortableHeader>
                        <TableHead>{t('operationPlan.table.vessels')}</TableHead>
                        <TableHead>{t('operationPlan.table.docks')}</TableHead>
                        <TableHead>{t('operationPlan.table.timeWindow')}</TableHead>
                        <SortableHeader field="status">
                            {t('operationPlan.table.status')}
                        </SortableHeader>
                        <SortableHeader field="algorithm">
                            {t('operationPlan.table.algorithm')}
                        </SortableHeader>
                        <TableHead>{t('operationPlan.table.tasks')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {plans.map((plan) => {
                        const startTime = getPlanStartTime(plan);
                        const endTime = getPlanEndTime(plan);
                        const vessels = getPlanVessels(plan);
                        const docks = getPlanDocks(plan);

                        return (
                            <TableRow
                                key={plan.id}
                                className="cursor-pointer hover:bg-muted/50"
                                onClick={() => onRowClick(plan)}
                            >
                                <TableCell className="font-medium">
                                    {format(new Date(plan.targetDate), 'MMM dd, yyyy')}
                                </TableCell>
                                <TableCell>
                                    {vessels.length > 0 ? (
                                        <span className="text-sm">{vessels.join(', ')}</span>
                                    ) : (
                                        <span className="text-muted-foreground">-</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {docks.length > 0 ? (
                                        <span className="text-sm">{docks.join(', ')}</span>
                                    ) : (
                                        <span className="text-muted-foreground">-</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {startTime && endTime ? (
                                        <span className="text-sm">
                                            {format(startTime, 'HH:mm')} - {format(endTime, 'HH:mm')}
                                        </span>
                                    ) : (
                                        <span className="text-muted-foreground">-</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <Badge className={statusColors[plan.status] || 'bg-gray-500'}>
                                        {t(`operationPlan.status.${plan.status}`, plan.status)}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <span className="text-sm capitalize">{plan.algorithm}</span>
                                </TableCell>
                                <TableCell>
                                    <Badge variant="outline">{plan.tasks.length}</Badge>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}
