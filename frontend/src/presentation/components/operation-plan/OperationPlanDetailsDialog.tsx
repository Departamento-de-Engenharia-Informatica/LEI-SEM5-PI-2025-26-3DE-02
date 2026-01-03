import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/presentation/components/ui/dialog';
import { Button } from '@/presentation/components/ui/button';
import { Badge } from '@/presentation/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/presentation/components/ui/tabs';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/presentation/components/ui/table';
import {
    OperationPlan,
    OperationPlanStatus,
    OperationTask,
    getPlanStartTime,
    getPlanEndTime,
    getPlanVessels,
    getPlanDocks,
} from '@/domain/operation-plan/entities/OperationPlan';
import { format } from 'date-fns';
import { ClipboardList, Calendar, User, Clock, MapPin, History, Edit, List } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EditOperationTaskDialog } from './EditOperationTaskDialog';

interface OperationPlanDetailsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    plan: OperationPlan | null;
    onPlanUpdated?: () => void;
}

const statusColors: Record<string, string> = {
    [OperationPlanStatus.Draft]: 'bg-yellow-500',
    [OperationPlanStatus.Approved]: 'bg-blue-500',
    [OperationPlanStatus.InProgress]: 'bg-purple-500',
    [OperationPlanStatus.Completed]: 'bg-green-500',
    [OperationPlanStatus.Cancelled]: 'bg-gray-500',
};

export function OperationPlanDetailsDialog({
    open,
    onOpenChange,
    plan,
    onPlanUpdated,
}: OperationPlanDetailsDialogProps) {
    const { t } = useTranslation();
    const [editingTask, setEditingTask] = useState<OperationTask | null>(null);
    const [editTaskDialogOpen, setEditTaskDialogOpen] = useState(false);

    if (!plan) return null;

    const startTime = getPlanStartTime(plan);
    const endTime = getPlanEndTime(plan);
    const vessels = getPlanVessels(plan);
    const docks = getPlanDocks(plan);
    const changeLog = plan.changeLog || [];

    const handleEditTask = (task: OperationTask) => {
        setEditingTask(task);
        setEditTaskDialogOpen(true);
    };

    const handleTaskEditSuccess = () => {
        onPlanUpdated?.();
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-w-6xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ClipboardList className="h-5 w-5" />
                            {t('operationPlan.detailsDialog.title', 'Operation Plan Details')}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-6">
                        {/* Plan Summary */}
                        <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <span className="font-medium block">
                                            {t('operationPlan.table.targetDate')}
                                        </span>
                                        <span>{format(new Date(plan.targetDate), 'MMM dd, yyyy')}</span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <span className="font-medium block">
                                            {t('operationPlan.table.timeWindow')}
                                        </span>
                                        <span>
                                            {startTime && endTime
                                                ? `${format(startTime, 'HH:mm')} - ${format(endTime, 'HH:mm')}`
                                                : '-'}
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <span className="font-medium block">
                                        {t('operationPlan.table.status')}
                                    </span>
                                    <Badge className={statusColors[plan.status] || 'bg-gray-500'}>
                                        {t(`operationPlan.status.${plan.status}`, plan.status)}
                                    </Badge>
                                </div>

                                <div>
                                    <span className="font-medium block">
                                        {t('operationPlan.table.algorithm')}
                                    </span>
                                    <span className="capitalize">{plan.algorithm}</span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <User className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <span className="font-medium block">
                                            {t('operationPlan.details.createdBy')}
                                        </span>
                                        <span>{plan.createdByName || plan.createdByUserId}</span>
                                    </div>
                                </div>

                                <div>
                                    <span className="font-medium block">
                                        {t('operationPlan.details.createdAt')}
                                    </span>
                                    <span>{format(new Date(plan.createdAt), 'MMM dd, yyyy HH:mm')}</span>
                                </div>
                            </div>

                            {/* Last Modified */}
                            {plan.lastModifiedAt && (
                                <div className="text-sm pt-2 border-t">
                                    <span className="font-medium">
                                        {t('operationPlan.details.lastModified', 'Last Modified')}:
                                    </span>{' '}
                                    {format(new Date(plan.lastModifiedAt), 'MMM dd, yyyy HH:mm')} by {plan.lastModifiedByEmail}
                                </div>
                            )}

                            {/* Vessels and Docks summary */}
                            <div className="grid grid-cols-2 gap-4 text-sm pt-2 border-t">
                                <div className="flex items-start gap-2">
                                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                                    <div>
                                        <span className="font-medium block">
                                            {t('operationPlan.table.vessels')}
                                        </span>
                                        <span>{vessels.length > 0 ? vessels.join(', ') : '-'}</span>
                                    </div>
                                </div>
                                <div>
                                    <span className="font-medium block">
                                        {t('operationPlan.table.docks')}
                                    </span>
                                    <span>{docks.length > 0 ? docks.join(', ') : '-'}</span>
                                </div>
                            </div>

                            {plan.notes && (
                                <div className="text-sm pt-2 border-t">
                                    <span className="font-medium block">
                                        {t('operationPlan.details.notes')}
                                    </span>
                                    <span className="text-muted-foreground">{plan.notes}</span>
                                </div>
                            )}
                        </div>

                        {/* Tabs for Tasks and Change History */}
                        <Tabs defaultValue="tasks" className="w-full">
                            <TabsList>
                                <TabsTrigger value="tasks" className="flex items-center gap-1">
                                    <List className="h-4 w-4" />
                                    {t('operationPlan.tabs.tasks', 'Tasks')}
                                    <Badge variant="outline" className="ml-1">{plan.tasks.length}</Badge>
                                </TabsTrigger>
                                <TabsTrigger value="history" className="flex items-center gap-1">
                                    <History className="h-4 w-4" />
                                    {t('operationPlan.tabs.history', 'Change History')}
                                    {changeLog.length > 0 && (
                                        <Badge variant="outline" className="ml-1">{changeLog.length}</Badge>
                                    )}
                                </TabsTrigger>
                            </TabsList>

                            {/* Tasks Tab */}
                            <TabsContent value="tasks" className="mt-4">
                                {plan.tasks.length > 0 ? (
                                    <div className="rounded-md border">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead className="w-[60px]">
                                                        {t('operationPlan.task.sequence')}
                                                    </TableHead>
                                                    <TableHead>{t('operationPlan.task.vessel')}</TableHead>
                                                    <TableHead>{t('operationPlan.task.operation')}</TableHead>
                                                    <TableHead>{t('operationPlan.task.location')}</TableHead>
                                                    <TableHead>{t('operationPlan.task.timeWindow')}</TableHead>
                                                    <TableHead>{t('operationPlan.task.resources')}</TableHead>
                                                    <TableHead className="w-[80px]">{t('common.actions')}</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {plan.tasks.map((task, index) => (
                                                    <TableRow key={task.id}>
                                                        <TableCell className="font-medium">
                                                            #{index + 1}
                                                        </TableCell>
                                                        <TableCell className="font-mono text-sm">
                                                            {task.vesselExternalId || '-'}
                                                        </TableCell>
                                                        <TableCell>{task.operationType}</TableCell>
                                                        <TableCell>{task.location || '-'}</TableCell>
                                                        <TableCell>
                                                            {format(new Date(task.startWindow), 'HH:mm')} -{' '}
                                                            {format(new Date(task.endWindow), 'HH:mm')}
                                                        </TableCell>
                                                        <TableCell>
                                                            {task.resources.length > 0 ? (
                                                                <div className="flex flex-wrap gap-1">
                                                                    {task.resources.map((res) => (
                                                                        <Badge
                                                                            key={res.id}
                                                                            variant="secondary"
                                                                            className="text-xs"
                                                                        >
                                                                            {res.resourceType}: {res.metadata || res.resourceId}
                                                                        </Badge>
                                                                    ))}
                                                                </div>
                                                            ) : (
                                                                '-'
                                                            )}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => handleEditTask(task)}
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                ) : (
                                    <div className="text-center text-muted-foreground py-4 border rounded-md">
                                        {t('operationPlan.noTasks', 'No tasks in this plan')}
                                    </div>
                                )}
                            </TabsContent>

                            {/* Change History Tab */}
                            <TabsContent value="history" className="mt-4">
                                {changeLog.length > 0 ? (
                                    <div className="rounded-md border">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>{t('operationPlan.history.date', 'Date')}</TableHead>
                                                    <TableHead>{t('operationPlan.history.user', 'User')}</TableHead>
                                                    <TableHead>{t('operationPlan.history.changes', 'Changes')}</TableHead>
                                                    <TableHead>{t('operationPlan.history.reason', 'Reason')}</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {changeLog.slice().reverse().map((entry) => (
                                                    <TableRow key={entry.id}>
                                                        <TableCell className="text-sm whitespace-nowrap">
                                                            {format(new Date(entry.changedAt), 'MMM dd, yyyy HH:mm')}
                                                        </TableCell>
                                                        <TableCell className="text-sm">
                                                            {entry.changedByEmail}
                                                        </TableCell>
                                                        <TableCell className="text-sm">
                                                            {entry.changes}
                                                        </TableCell>
                                                        <TableCell className="text-sm text-muted-foreground">
                                                            {entry.reason}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                ) : (
                                    <div className="text-center text-muted-foreground py-8 border rounded-md">
                                        {t('operationPlan.history.empty', 'No changes have been made to this plan yet')}
                                    </div>
                                )}
                            </TabsContent>
                        </Tabs>

                        {/* Actions */}
                        <div className="flex justify-end pt-2">
                            <Button variant="outline" onClick={() => onOpenChange(false)}>
                                {t('common.close', 'Close')}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Edit Task Dialog */}
            <EditOperationTaskDialog
                open={editTaskDialogOpen}
                onOpenChange={setEditTaskDialogOpen}
                planId={plan.id}
                task={editingTask}
                onSuccess={handleTaskEditSuccess}
            />
        </>
    );
}
