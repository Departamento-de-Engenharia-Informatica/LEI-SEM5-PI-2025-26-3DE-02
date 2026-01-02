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
import { Plus, Search } from 'lucide-react';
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
            {/* Header */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                <h1 className="text-2xl font-bold">{t('vve.title')}</h1>
                <Button onClick={() => setCreateDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    {t('vve.create')}
                </Button>
            </div>

            {/* Filters */}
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

            {/* Table */}
            <VesselVisitExecutionTable
                vves={vves}
                onEdit={handleEdit}
            />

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
