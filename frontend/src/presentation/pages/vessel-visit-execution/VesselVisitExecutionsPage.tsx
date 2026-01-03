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
import { Ship, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
    VesselVisitExecution,
    VveStatus,
} from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';
import {
    useVesselVisitExecutionList,
} from '@/presentation/hooks/vessel-visit-execution/useVesselVisitExecution';
import { VesselVisitExecutionTable } from '@/presentation/components/vessel-visit-execution/VesselVisitExecutionTable';
import { CreateVveFromVvnDialog } from '@/presentation/components/vessel-visit-execution/CreateVveFromVvnDialog';
import { EditVveDialog } from '@/presentation/components/vessel-visit-execution/EditVveDialog';

export function VesselVisitExecutionsPage() {
    const { t } = useTranslation();
    const {
        vves,
        isLoading,
        isError,
        error,
        searchQuery,
        setSearchQuery,
        statusFilter,
        setStatusFilter,
    } = useVesselVisitExecutionList();

    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [selectedVve, setSelectedVve] = useState<VesselVisitExecution | null>(null);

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
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        {/* Search */}
                        <div className="md:col-span-2">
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
                </CardContent>
            </Card>

            {/* Results Card */}
            <Card className="shadow-enterprise">
                <CardContent className="pt-6">
                    <div className="text-sm text-muted-foreground mb-4">
                        {t('vve.results', 'Showing {{count}} vessel visit execution(s)', {
                            count: vves.length,
                        })}
                    </div>
                    <VesselVisitExecutionTable
                        vves={vves}
                        onEdit={handleEdit}
                    />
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
