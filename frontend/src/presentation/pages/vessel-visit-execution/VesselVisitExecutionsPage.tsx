import { useState } from 'react';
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
import { Tabs, TabsList, TabsTrigger } from '@/presentation/components/ui/tabs';
import { Ship, Plus, Search, Table as TableIcon, CalendarDays, Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
    VesselVisitExecution,
    VveStatus,
} from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';
import {
    useVesselVisitExecutionList,
} from '@/presentation/hooks/vessel-visit-execution/useVesselVisitExecution';
import { VesselVisitExecutionTable } from '@/presentation/components/vessel-visit-execution/VesselVisitExecutionTable';
import { VveTimelineView } from '@/presentation/components/vessel-visit-execution/VveTimelineView';
import { CreateVveFromVvnDialog } from '@/presentation/components/vessel-visit-execution/CreateVveFromVvnDialog';
import { EditVveDialog } from '@/presentation/components/vessel-visit-execution/EditVveDialog';

export function VesselVisitExecutionsPage() {
    const { t } = useTranslation();
    const {
        vves,
        isLoading,
        isFiltering,
        isError,
        error,
        searchQuery,
        setSearchQuery,
        statusFilter,
        setStatusFilter,
        vesselFilter,
        setVesselFilter,
        dateRange,
        setDateRange,
    } = useVesselVisitExecutionList();

    const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table');
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [selectedVve, setSelectedVve] = useState<VesselVisitExecution | null>(null);

    // Check if any filter is active
    const hasActiveFilters = searchQuery || vesselFilter || statusFilter || dateRange.from || dateRange.to;

    const handleClearFilters = () => {
        setSearchQuery('');
        setVesselFilter('');
        setStatusFilter(undefined);
        setDateRange({});
    };

    const handleEdit = (vve: VesselVisitExecution) => {
        setSelectedVve(vve);
        setEditDialogOpen(true);
    };

    const handleEditDialogClose = (open: boolean) => {
        setEditDialogOpen(open);
        if (!open) {
            setSelectedVve(null);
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
                            <Ship className="h-5 w-5 text-primary" />
                            {t('vve.title')}
                        </CardTitle>
                        <Button
                            className="gap-2 bg-blue-600 text-white hover:bg-blue-700"
                            onClick={() => setCreateDialogOpen(true)}
                        >
                            <Plus className="h-4 w-4" />
                            {t('vve.create')}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Filters Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                        {/* Search */}
                        <div className="md:col-span-1">
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('common.search')}
                            </label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder={t('common.search')}
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                        </div>

                        {/* Vessel Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('vve.filterByVessel')}
                            </label>
                            <div className="relative">
                                <Ship className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder={t('vve.filterByVessel')}
                                    value={vesselFilter}
                                    onChange={(e) => setVesselFilter(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                        </div>

                        {/* From Date */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('vve.fromDate')}
                            </label>
                            <Input
                                type="date"
                                value={dateRange.from || ''}
                                onChange={(e) => setDateRange({ ...dateRange, from: e.target.value || undefined })}
                                className="bg-background"
                            />
                        </div>

                        {/* To Date */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('vve.toDate')}
                            </label>
                            <Input
                                type="date"
                                value={dateRange.to || ''}
                                onChange={(e) => setDateRange({ ...dateRange, to: e.target.value || undefined })}
                                className="bg-background"
                            />
                        </div>

                        {/* Status Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('common.status', 'Status')}
                            </label>
                            <Select
                                value={statusFilter || 'all'}
                                onValueChange={(value) =>
                                    setStatusFilter(value === 'all' ? undefined : (value as VveStatus))
                                }
                            >
                                <SelectTrigger className="bg-background">
                                    <SelectValue placeholder={t('common.filter')} />
                                </SelectTrigger>
                                <SelectContent className="bg-background z-[100]">
                                    <SelectItem value="all">{t('common.all')}</SelectItem>
                                    {Object.values(VveStatus).map((status) => (
                                        <SelectItem key={status} value={status}>
                                            {t(`vve.status.${status}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Clear Filters Button */}
                    {hasActiveFilters && (
                        <div className="flex justify-end">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleClearFilters}
                                className="gap-1.5 text-muted-foreground hover:text-foreground"
                            >
                                <X className="h-4 w-4" />
                                {t('common.clearFilters')}
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Results Card */}
            <Card className="shadow-enterprise">
                <CardContent className="pt-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            {isFiltering && (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            )}
                            <span>
                                {isFiltering
                                    ? t('vve.filtering')
                                    : t('vve.results', 'Showing {{count}} vessel visit execution(s)', {
                                        count: vves.length,
                                    })}
                            </span>
                        </div>
                        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'table' | 'timeline')}>
                            <TabsList className="grid w-[200px] grid-cols-2">
                                <TabsTrigger value="table" className="gap-1.5">
                                    <TableIcon className="h-4 w-4" />
                                    {t('vve.tableView')}
                                </TabsTrigger>
                                <TabsTrigger value="timeline" className="gap-1.5">
                                    <CalendarDays className="h-4 w-4" />
                                    {t('vve.timelineView')}
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </div>

                    {viewMode === 'table' ? (
                        <VesselVisitExecutionTable
                            vves={vves}
                            onEdit={handleEdit}
                        />
                    ) : (
                        <VveTimelineView vves={vves} />
                    )}
                </CardContent>
            </Card>

            {/* Dialogs */}
            <CreateVveFromVvnDialog
                open={createDialogOpen}
                onOpenChange={setCreateDialogOpen}
            />

            <EditVveDialog
                open={editDialogOpen}
                onOpenChange={handleEditDialogClose}
                vve={selectedVve}
            />
        </div>
    );
}

export default VesselVisitExecutionsPage;
