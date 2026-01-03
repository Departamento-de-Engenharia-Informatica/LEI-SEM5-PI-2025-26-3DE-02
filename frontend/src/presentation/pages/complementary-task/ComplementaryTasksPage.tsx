import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, ClipboardList, Pencil, Trash2, Search, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/presentation/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/presentation/components/ui/card';
import { Badge } from '@/presentation/components/ui/badge';
import { Input } from '@/presentation/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/presentation/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/presentation/components/ui/select';
import {
    useComplementaryTasks,
    useDeleteComplementaryTask,
    ComplementaryTask,
    TaskCompletionStatus,
    STATUS_LABELS,
    STATUS_COLORS,
    ComplementaryTaskFilters
} from '@/modules/complementary-task';
import { useComplementaryTaskCategories } from '@/modules/complementary-task-category';
import { ComplementaryTaskDialog } from '@/presentation/components/complementary-task/ComplementaryTaskDialog';

export function ComplementaryTasksPage() {
    const { t } = useTranslation();
    const [filters, setFilters] = useState<ComplementaryTaskFilters>({});
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState<ComplementaryTask | null>(null);

    const { tasks, loading, refetch } = useComplementaryTasks(filters);
    const { deleteTask } = useDeleteComplementaryTask();
    const { data: categories } = useComplementaryTaskCategories({ isActive: true });

    const handleCreate = () => {
        setSelectedTask(null);
        setIsDialogOpen(true);
    };

    const handleEdit = (task: ComplementaryTask) => {
        setSelectedTask(task);
        setIsDialogOpen(true);
    };

    const handleDelete = async (task: ComplementaryTask) => {
        if (confirm(t('complementaryTask.confirmDelete', 'Are you sure you want to delete this task?'))) {
            try {
                await deleteTask(task.id);
                refetch();
            } catch (error) {
                console.error('Failed to delete task:', error);
            }
        }
    };

    const handleDialogClose = (open: boolean) => {
        setIsDialogOpen(open);
        if (!open) {
            refetch();
        }
    };

    const getCategoryName = (categoryId: string) => {
        const category = categories?.find(c => c.id === categoryId);
        return category ? `${category.code} - ${category.name}` : categoryId;
    };

    const formatDateTime = (date: Date) => {
        try {
            return format(new Date(date), 'dd/MM/yyyy HH:mm');
        } catch {
            return '-';
        }
    };

    const calculateDuration = (startTime: Date, endTime?: Date) => {
        if (!endTime) return '-';
        const diff = new Date(endTime).getTime() - new Date(startTime).getTime();
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        return `${hours}h ${minutes}m`;
    };

    return (
        <div className="space-y-6">
            {/* Ongoing Impacting Tasks Alert */}
            {tasks.filter(t => t.completionStatus === 'Ongoing' && t.impactsOperations).length > 0 && (
                <Card className="border-orange-500 bg-orange-50">
                    <CardContent className="pt-6">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5" />
                            <div>
                                <h3 className="font-semibold text-orange-900">
                                    {t('complementaryTask.ongoingImpact.title', 'Active Tasks Impacting Operations')}
                                </h3>
                                <p className="text-sm text-orange-700 mt-1">
                                    {t('complementaryTask.ongoingImpact.message', 
                                        `${tasks.filter(t => t.completionStatus === 'Ongoing' && t.impactsOperations).length} task(s) are currently suspending cargo operations.`)}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            <Card className="shadow-enterprise">
                <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <ClipboardList className="h-5 w-5 text-primary" />
                            {t('complementaryTask.title', 'Complementary Tasks')}
                        </CardTitle>
                        <Button
                            className="gap-2 bg-blue-600 text-white hover:bg-blue-700"
                            onClick={handleCreate}
                        >
                            <Plus className="h-4 w-4" />
                            {t('complementaryTask.create', 'Log Task')}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Filters */}
                    <div className="grid grid-cols-1 md:grid-cols-6 gap-4 items-end">
                        {/* VVE ID Search */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('complementaryTask.filters.vveId', 'VVE ID')}
                            </label>
                            <Input
                                placeholder="VVE-0001"
                                value={filters.vveId || ''}
                                onChange={(e) => setFilters({ ...filters, vveId: e.target.value || undefined })}
                            />
                        </div>

                        {/* Vessel Identifier */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('complementaryTask.filters.vessel', 'Vessel')}
                            </label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder={t('complementaryTask.filters.vesselPlaceholder', 'Vessel name or IMO...')}
                                    value={filters.vesselIdentifier || ''}
                                    onChange={(e) => setFilters({ ...filters, vesselIdentifier: e.target.value || undefined })}
                                    className="pl-9"
                                />
                            </div>
                        </div>

                        {/* Status Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('complementaryTask.filters.status', 'Status')}
                            </label>
                            <Select
                                value={filters.completionStatus || 'all'}
                                onValueChange={(value) => setFilters({ ...filters, completionStatus: value === 'all' ? undefined : value as TaskCompletionStatus })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('common.all', 'All')}</SelectItem>
                                    <SelectItem value="Ongoing">{t('complementaryTask.status.Ongoing', 'Ongoing')}</SelectItem>
                                    <SelectItem value="Completed">{t('complementaryTask.status.Completed', 'Completed')}</SelectItem>
                                    <SelectItem value="Cancelled">{t('complementaryTask.status.Cancelled', 'Cancelled')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Impact Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('complementaryTask.filters.impact', 'Impact')}
                            </label>
                            <Select
                                value={filters.impactsOperations === undefined ? 'all' : filters.impactsOperations.toString()}
                                onValueChange={(value) => setFilters({ 
                                    ...filters, 
                                    impactsOperations: value === 'all' ? undefined : value === 'true' 
                                })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('common.all', 'All')}</SelectItem>
                                    <SelectItem value="true">{t('complementaryTask.filters.impacting', 'Impacting')}</SelectItem>
                                    <SelectItem value="false">{t('complementaryTask.filters.parallel', 'Parallel')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Date Range - From */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('complementaryTask.filters.fromDate', 'From')}
                            </label>
                            <Input
                                type="date"
                                value={filters.fromDate || ''}
                                onChange={(e) => setFilters({ ...filters, fromDate: e.target.value || undefined })}
                            />
                        </div>

                        {/* Date Range - To */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('complementaryTask.filters.toDate', 'To')}
                            </label>
                            <Input
                                type="date"
                                value={filters.toDate || ''}
                                onChange={(e) => setFilters({ ...filters, toDate: e.target.value || undefined })}
                            />
                        </div>
                    </div>

                    {/* Tasks Table */}
                    {loading ? (
                        <div className="text-center py-8 text-muted-foreground">
                            {t('common.loading', 'Loading...')}
                        </div>
                    ) : tasks.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            {t('complementaryTask.noTasks', 'No complementary tasks found.')}
                        </div>
                    ) : (
                        <div className="border rounded-lg overflow-hidden">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>{t('complementaryTask.table.vveId', 'VVE')}</TableHead>
                                        <TableHead>{t('complementaryTask.table.category', 'Category')}</TableHead>
                                        <TableHead>{t('complementaryTask.table.responsibleTeam', 'Team')}</TableHead>
                                        <TableHead>{t('complementaryTask.table.startTime', 'Start')}</TableHead>
                                        <TableHead>{t('complementaryTask.table.endTime', 'End')}</TableHead>
                                        <TableHead>{t('complementaryTask.table.duration', 'Duration')}</TableHead>
                                        <TableHead>{t('complementaryTask.table.impact', 'Impact')}</TableHead>
                                        <TableHead>{t('complementaryTask.table.status', 'Status')}</TableHead>
                                        <TableHead className="text-right">{t('common.actions', 'Actions')}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {tasks.map((task) => (
                                        <TableRow 
                                            key={task.id}
                                            className={task.completionStatus === 'Ongoing' && task.impactsOperations ? 'bg-orange-50' : ''}
                                        >
                                            <TableCell className="font-mono text-sm">{task.vveId}</TableCell>
                                            <TableCell className="text-sm">{getCategoryName(task.categoryId)}</TableCell>
                                            <TableCell className="text-sm">{task.responsibleTeam}</TableCell>
                                            <TableCell className="text-sm">{formatDateTime(task.startTime)}</TableCell>
                                            <TableCell className="text-sm">
                                                {task.endTime ? formatDateTime(task.endTime) : '-'}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {calculateDuration(task.startTime, task.endTime)}
                                            </TableCell>
                                            <TableCell>
                                                {task.impactsOperations ? (
                                                    <Badge variant="destructive" className="text-xs">
                                                        <AlertTriangle className="h-3 w-3 mr-1" />
                                                        {t('complementaryTask.impact.suspends', 'Suspends')}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="secondary" className="text-xs">
                                                        {t('complementaryTask.impact.parallel', 'Parallel')}
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge className={`text-xs ${STATUS_COLORS[task.completionStatus]}`}>
                                                    {t(`complementaryTask.status.${task.completionStatus}`, STATUS_LABELS[task.completionStatus])}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        onClick={() => handleEdit(task)}
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-destructive hover:text-destructive"
                                                        onClick={() => handleDelete(task)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}

                    <div className="text-sm text-muted-foreground">
                        {t('complementaryTask.totalTasks', `Total: ${tasks.length} task(s)`)}
                    </div>
                </CardContent>
            </Card>

            <ComplementaryTaskDialog
                open={isDialogOpen}
                onOpenChange={handleDialogClose}
                task={selectedTask}
            />
        </div>
    );
}

