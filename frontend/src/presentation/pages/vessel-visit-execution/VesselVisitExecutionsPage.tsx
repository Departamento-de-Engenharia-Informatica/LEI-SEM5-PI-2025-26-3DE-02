import { useState } from 'react';
import { Button } from '@/presentation/components/ui/button';
import { Input } from '@/presentation/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/presentation/components/ui/select';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/presentation/components/ui/tabs';
import { Plus, Search, Table as TableIcon, BarChart3 } from 'lucide-react';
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

    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [selectedVve, setSelectedVve] = useState<VesselVisitExecution | null>(null);
    const [activeTab, setActiveTab] = useState('table');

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

    const handleClearFilters = () => {
        setSearchQuery('');
        setStatusFilter(undefined);
        setVesselFilter('');
        setDateRange({});
    };

    const hasActiveFilters = searchQuery || statusFilter || vesselFilter || dateRange.from || dateRange.to;


    if (isError) {
        return (
            <div className="text-center text-red-500 py-12">
                {(error as Error)?.message || t('common.error')}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                <h1 className="text-2xl font-bold">{t('vve.title')}</h1>
                <Button onClick={() => setCreateDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    {t('vve.create')}
                </Button>
            </div>

            {/* Filters */}
            <div className="space-y-4">
                {/* Row 1: Search and Status */}
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={t('common.search')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9"
                        />
                    </div>
                    <Select
                        value={statusFilter || 'all'}
                        onValueChange={(value) =>
                            setStatusFilter(value === 'all' ? undefined : (value as VveStatus))
                        }
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder={t('common.filter')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t('common.all')}</SelectItem>
                            {Object.values(VveStatus).map((status) => (
                                <SelectItem key={status} value={status}>
                                    {t(`vve.status.${status}`)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Row 2: Vessel and Date Range */}
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                    <Input
                        placeholder={t('vve.filterByVessel')}
                        value={vesselFilter}
                        onChange={(e) => setVesselFilter(e.target.value)}
                        className="w-full sm:w-[200px]"
                    />
                    <div className="flex gap-2 items-center">
                        <Input
                            type="date"
                            value={dateRange.from || ''}
                            onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value || undefined }))}
                            className="w-[160px]"
                        />
                        <span className="text-muted-foreground">-</span>
                        <Input
                            type="date"
                            value={dateRange.to || ''}
                            onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value || undefined }))}
                            className="w-[160px]"
                        />
                    </div>
                    {hasActiveFilters && (
                        <Button variant="ghost" onClick={handleClearFilters}>
                            {t('common.clearFilters')}
                        </Button>
                    )}
                </div>
            </div>

            {/* Results count with loading indicator */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {(isLoading || isFiltering) && (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                )}
                <span>
                    {isFiltering
                        ? t('vve.filtering')
                        : t('vve.resultsCount', { count: vves.length })
                    }
                </span>
            </div>

            {/* Tabs for Table/Timeline views */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList>
                    <TabsTrigger value="table" className="flex items-center gap-2">
                        <TableIcon className="h-4 w-4" />
                        {t('vve.tableView')}
                    </TabsTrigger>
                    <TabsTrigger value="timeline" className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4" />
                        {t('vve.timelineView')}
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="table" className="mt-4">
                    <VesselVisitExecutionTable
                        vves={vves}
                        onEdit={handleEdit}
                    />
                </TabsContent>
                <TabsContent value="timeline" className="mt-4">
                    <VveTimelineView vves={vves} />
                </TabsContent>
            </Tabs>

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
