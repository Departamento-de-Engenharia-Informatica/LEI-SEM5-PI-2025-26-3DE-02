import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/presentation/components/ui/card';
import { Button } from '@/presentation/components/ui/button';
import { Input } from '@/presentation/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/presentation/components/ui/select';
import { ClipboardList, Search, X, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OperationPlan, OperationPlanStatus } from '@/domain/operation-plan/entities/OperationPlan';
import { useOperationPlanList } from '@/presentation/hooks/operation-plan/useOperationPlanList';
import { OperationPlanTable } from '@/presentation/components/operation-plan/OperationPlanTable';
import { OperationPlanDetailsDialog } from '@/presentation/components/operation-plan/OperationPlanDetailsDialog';

export function OperationPlansPage() {
    const { t } = useTranslation();
    const {
        plans,
        isLoading,
        isError,
        error,
        refetch,
        startDate,
        setStartDate,
        endDate,
        setEndDate,
        vesselSearch,
        setVesselSearch,
        statusFilter,
        setStatusFilter,
        clearFilters,
        sortBy,
        sortOrder,
        handleSort,
    } = useOperationPlanList();

    // Use ID for selection to ensure we always show the latest data from the list
    const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);

    // Derive selected plan from the latest list
    const selectedPlan = useMemo(() =>
        plans.find(p => p.id === selectedPlanId) || null,
        [plans, selectedPlanId]
    );

    const hasFilters = startDate || endDate || vesselSearch || statusFilter;

    const handleRowClick = (plan: OperationPlan) => {
        setSelectedPlanId(plan.id);
        setDialogOpen(true);
    };

    const handleDialogClose = (open: boolean) => {
        setDialogOpen(open);
        if (!open) {
            setSelectedPlanId(null);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="text-center text-red-500 py-12">
                {(error as Error)?.message || t('common.error')}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header Card */}
            <Card className="shadow-enterprise">
                <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <ClipboardList className="h-5 w-5 text-primary" />
                            {t('operationPlan.title')}
                        </CardTitle>
                        <Button variant="outline" size="sm" onClick={() => refetch()}>
                            <RefreshCw className="h-4 w-4 mr-2" />
                            {t('common.refresh', 'Refresh')}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Filters Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                        {/* Vessel Search */}
                        <div className="lg:col-span-2">
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('operationPlan.filters.vessel')}
                            </label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder={t('operationPlan.filters.vesselPlaceholder')}
                                    value={vesselSearch}
                                    onChange={(e) => setVesselSearch(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                        </div>

                        {/* Start Date */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('operationPlan.filters.startDate')}
                            </label>
                            <Input
                                type="date"
                                value={startDate || ''}
                                onChange={(e) => setStartDate(e.target.value || undefined)}
                            />
                        </div>

                        {/* End Date */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('operationPlan.filters.endDate')}
                            </label>
                            <Input
                                type="date"
                                value={endDate || ''}
                                onChange={(e) => setEndDate(e.target.value || undefined)}
                            />
                        </div>

                        {/* Status Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('operationPlan.filters.status')}
                            </label>
                            <Select
                                value={statusFilter || 'all'}
                                onValueChange={(value) =>
                                    setStatusFilter(value === 'all' ? undefined : (value as OperationPlanStatus))
                                }
                            >
                                <SelectTrigger className="bg-background">
                                    <SelectValue placeholder={t('common.filter')} />
                                </SelectTrigger>
                                <SelectContent className="bg-background z-[100]">
                                    <SelectItem value="all">{t('common.all')}</SelectItem>
                                    {Object.values(OperationPlanStatus).map((status) => (
                                        <SelectItem key={status} value={status}>
                                            {t(`operationPlan.status.${status}`, status)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Clear Filters - only show when filters are active */}
                    {hasFilters && (
                        <div className="flex justify-end">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearFilters}
                                className="text-muted-foreground hover:text-foreground"
                            >
                                <X className="h-4 w-4 mr-1" />
                                {t('operationPlan.filters.clear', 'Clear Filters')}
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Results Card */}
            <Card className="shadow-enterprise">
                <CardContent className="pt-6">
                    <div className="text-sm text-muted-foreground mb-4">
                        {t('operationPlan.results', 'Showing {{count}} operation plan(s)', {
                            count: plans.length,
                        })}
                    </div>
                    <OperationPlanTable
                        plans={plans}
                        sortBy={sortBy}
                        sortOrder={sortOrder}
                        onSort={handleSort}
                        onRowClick={handleRowClick}
                    />
                </CardContent>
            </Card>

            {/* Details Dialog */}
            <OperationPlanDetailsDialog
                open={dialogOpen}
                onOpenChange={handleDialogClose}
                plan={selectedPlan}
                onPlanUpdated={() => refetch()}
            />
        </div>
    );
}

export default OperationPlansPage;
