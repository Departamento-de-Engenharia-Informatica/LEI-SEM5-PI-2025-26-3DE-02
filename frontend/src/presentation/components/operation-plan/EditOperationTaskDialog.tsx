import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/presentation/components/ui/dialog';
import { Button } from '@/presentation/components/ui/button';
import { Input } from '@/presentation/components/ui/input';
import { Label } from '@/presentation/components/ui/label';
import { Textarea } from '@/presentation/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/presentation/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/presentation/components/ui/alert';
import { Badge } from '@/presentation/components/ui/badge';
import { Card, CardContent } from '@/presentation/components/ui/card';
import { Loader2, AlertTriangle, Clock, MapPin, Plus, X, Boxes, Users } from 'lucide-react';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
    OperationTask,
    AssignedResource,
    ResourceConflict,
    CreateResourceData,
} from '@/domain/operation-plan/entities/OperationPlan';
import { useUpdateOperationTask } from '@/presentation/hooks/operation-plan/useOperationPlanMutations';
import { resourceContainer } from '@/infrastructure/resource/di/resourceContainer';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { staffMemberContainer } from '@/infrastructure/staff-member/di/staffMemberContainer';
import { storageAreaContainer } from '@/infrastructure/storage-area/di/storageAreaContainer';
import { Resource } from '@/domain/resource/entities/Resource';
import { Dock } from '@/domain/dock/entities/Dock';

interface EditOperationTaskDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    planId: string;
    task: OperationTask | null;
    onSuccess?: () => void;
}

export function EditOperationTaskDialog({
    open,
    onOpenChange,
    planId,
    task,
    onSuccess,
}: EditOperationTaskDialogProps) {
    const { t } = useTranslation();
    const { updateTask, isLoading } = useUpdateOperationTask();

    // Form state
    const [startWindow, setStartWindow] = useState('');
    const [endWindow, setEndWindow] = useState('');
    const [location, setLocation] = useState('');
    const [remarks, setRemarks] = useState('');
    const [changeReason, setChangeReason] = useState('');
    const [conflicts, setConflicts] = useState<ResourceConflict[]>([]);
    const [assignedResources, setAssignedResources] = useState<CreateResourceData[]>([]);

    // Fetch available resources
    const { data: resources = [] } = useQuery({
        queryKey: ['resources'],
        queryFn: () => resourceContainer.getAllResourcesUseCase().execute(),
        enabled: open,
    });

    // Fetch available docks
    const { data: docks = [] } = useQuery({
        queryKey: ['docks'],
        queryFn: () => dockContainer.getAllDocksUseCase().execute(),
        enabled: open,
    });

    // Fetch staff members
    const { data: staffMembers = [] } = useQuery({
        queryKey: ['staff-members'],
        queryFn: () => staffMemberContainer.getAllStaffMembersUseCase().execute(),
        enabled: open,
    });

    // Fetch storage areas
    const { data: storageAreas = [] } = useQuery({
        queryKey: ['storage-areas'],
        queryFn: () => storageAreaContainer.getAllStorageAreasUseCase().execute(),
        enabled: open,
    });

    // Filter resources by type
    const cranes = resources.filter((r: Resource) => r.kind.startsWith('Crane') && r.status === 'Active');
    const trucks = resources.filter((r: Resource) => r.kind === 'Truck' && r.status === 'Active');
    const otherResources = resources.filter((r: Resource) => r.kind === 'Other' && r.status === 'Active');
    const activeDocks = docks;
    // Staff status from backend: AVAILABLE, UNAVAILABLE, INACTIVE
    const activeStaff = staffMembers.filter((s: any) => s.status === 'AVAILABLE');
    // StorageArea doesn't have status field, show all
    const activeStorageAreas = storageAreas;

    // Sync state with task prop
    useEffect(() => {
        if (task && open) {
            setStartWindow(format(new Date(task.startWindow), "yyyy-MM-dd'T'HH:mm"));
            setEndWindow(format(new Date(task.endWindow), "yyyy-MM-dd'T'HH:mm"));
            setLocation(task.location || '');
            setRemarks(task.remarks || '');
            setChangeReason('');
            setConflicts([]);
            // Convert existing resources to CreateResourceData format
            setAssignedResources(
                task.resources.map((r) => ({
                    resourceId: r.resourceId,
                    resourceType: r.resourceType,
                    startWindow: r.startWindow,
                    endWindow: r.endWindow,
                    metadata: r.metadata,
                }))
            );
        }
    }, [task, open]);

    const handleAddResource = (resourceId: string, resourceType: string, metadata: string) => {
        if (!resourceId) return;
        // Check if already assigned
        if (assignedResources.some((r) => r.resourceId === resourceId)) return;

        setAssignedResources([
            ...assignedResources,
            {
                resourceId,
                resourceType,
                startWindow: new Date(startWindow).toISOString(),
                endWindow: new Date(endWindow).toISOString(),
                metadata,
            },
        ]);
    };

    const handleRemoveResource = (resourceId: string) => {
        setAssignedResources(assignedResources.filter((r) => r.resourceId !== resourceId));
    };

    const handleSave = async () => {
        if (!task || !changeReason.trim()) return;

        const result = await updateTask({
            planId,
            taskId: task.id,
            data: {
                startWindow: new Date(startWindow).toISOString(),
                endWindow: new Date(endWindow).toISOString(),
                location: location || undefined,
                remarks: remarks || undefined,
                resources: assignedResources,
                changeReason: changeReason.trim(),
            },
        });

        if (result.conflicts.length > 0) {
            setConflicts(result.conflicts);
        } else if (result.plan) {
            onOpenChange(false);
            onSuccess?.();
        }
    };

    if (!task) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5" />
                        {t('operationPlan.edit.taskTitle', 'Edit Task')} #{task.sequenceNo}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Task Info */}
                    <div className="bg-muted/50 rounded-lg p-3 text-sm">
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <span className="font-medium">{t('operationPlan.task.vessel')}:</span>{' '}
                                <span className="font-mono">{task.vesselExternalId}</span>
                            </div>
                            <div>
                                <span className="font-medium">{t('operationPlan.task.operation')}:</span>{' '}
                                {task.operationType}
                            </div>
                        </div>
                    </div>

                    {/* Conflict Alert */}
                    {conflicts.length > 0 && (
                        <Alert variant="destructive">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertTitle>{t('operationPlan.edit.conflictTitle', 'Resource Conflicts Detected')}</AlertTitle>
                            <AlertDescription>
                                <ul className="list-disc pl-4 mt-2 space-y-1">
                                    {conflicts.map((c, i) => (
                                        <li key={i}>{c.message}</li>
                                    ))}
                                </ul>
                            </AlertDescription>
                        </Alert>
                    )}

                    {/* Time Window Section */}
                    <Card>
                        <CardContent className="pt-4">
                            <h4 className="font-medium mb-3 flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                {t('operationPlan.edit.timeWindow', 'Time Window')}
                            </h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="startWindow">
                                        {t('operationPlan.edit.startTime', 'Start Time')}
                                    </Label>
                                    <Input
                                        id="startWindow"
                                        type="datetime-local"
                                        value={startWindow}
                                        onChange={(e) => setStartWindow(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="endWindow">
                                        {t('operationPlan.edit.endTime', 'End Time')}
                                    </Label>
                                    <Input
                                        id="endWindow"
                                        type="datetime-local"
                                        value={endWindow}
                                        onChange={(e) => setEndWindow(e.target.value)}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Location Section */}
                    <Card>
                        <CardContent className="pt-4">
                            <h4 className="font-medium mb-3 flex items-center gap-2">
                                <MapPin className="h-4 w-4" />
                                {t('operationPlan.edit.location', 'Location / Dock')}
                            </h4>
                            <Select value={location} onValueChange={setLocation}>
                                <SelectTrigger className="bg-background">
                                    <SelectValue placeholder={t('operationPlan.edit.selectDock', 'Select a dock')} />
                                </SelectTrigger>
                                <SelectContent className="bg-background z-[200]">
                                    {activeDocks.map((dock: Dock) => (
                                        <SelectItem key={dock.id} value={dock.name}>
                                            {dock.name} - {dock.terminal} / {dock.berth}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </CardContent>
                    </Card>

                    {/* Resources Section */}
                    <Card>
                        <CardContent className="pt-4 space-y-4">
                            <h4 className="font-medium flex items-center gap-2">
                                <Boxes className="h-4 w-4" />
                                {t('operationPlan.edit.resources', 'Assigned Resources')}
                            </h4>

                            {/* Currently assigned resources */}
                            {assignedResources.length > 0 && (
                                <div className="space-y-2">
                                    <Label className="text-xs text-muted-foreground">Currently Assigned</Label>
                                    <div className="flex flex-wrap gap-2">
                                        {assignedResources.map((res) => (
                                            <Badge key={res.resourceId} variant="secondary" className="pl-3 pr-1 py-1">
                                                <span className="mr-2">
                                                    {res.resourceType}: {res.metadata || res.resourceId}
                                                </span>
                                                <button
                                                    onClick={() => handleRemoveResource(res.resourceId)}
                                                    className="ml-1 rounded-full p-0.5 hover:bg-destructive/20"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Add Crane */}
                            <div className="space-y-2">
                                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Boxes className="h-3 w-3" />
                                    {t('operationPlan.edit.addCrane', 'Add Crane')}
                                </Label>
                                <div className="flex gap-2">
                                    <Select
                                        onValueChange={(value) => {
                                            const crane = cranes.find((c: Resource) => c.id.toString() === value);
                                            if (crane) {
                                                handleAddResource(crane.id.toString(), crane.kind, crane.code);
                                            }
                                        }}
                                    >
                                        <SelectTrigger className="bg-background flex-1">
                                            <SelectValue placeholder={t('operationPlan.edit.selectCrane', 'Select a crane')} />
                                        </SelectTrigger>
                                        <SelectContent className="bg-background z-[200]">
                                            {cranes.map((crane: Resource) => (
                                                <SelectItem
                                                    key={crane.id}
                                                    value={crane.id.toString()}
                                                    disabled={assignedResources.some((r) => r.resourceId === crane.id.toString())}
                                                >
                                                    {crane.code} - {crane.description} ({crane.kind})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Add Truck */}
                            {trucks.length > 0 && (
                                <div className="space-y-2">
                                    <Label className="text-xs text-muted-foreground">
                                        {t('operationPlan.edit.addTruck', 'Add Truck')}
                                    </Label>
                                    <div className="flex gap-2">
                                        <Select
                                            onValueChange={(value) => {
                                                const truck = trucks.find((t: Resource) => t.id.toString() === value);
                                                if (truck) {
                                                    handleAddResource(truck.id.toString(), truck.kind, truck.code);
                                                }
                                            }}
                                        >
                                            <SelectTrigger className="bg-background flex-1">
                                                <SelectValue placeholder={t('operationPlan.edit.selectTruck', 'Select a truck')} />
                                            </SelectTrigger>
                                            <SelectContent className="bg-background z-[200]">
                                                {trucks.map((truck: Resource) => (
                                                    <SelectItem
                                                        key={truck.id}
                                                        value={truck.id.toString()}
                                                        disabled={assignedResources.some((r) => r.resourceId === truck.id.toString())}
                                                    >
                                                        {truck.code} - {truck.description}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            )}

                            {/* Add Other Equipment */}
                            {otherResources.length > 0 && (
                                <div className="space-y-2">
                                    <Label className="text-xs text-muted-foreground">
                                        {t('operationPlan.edit.addOther', 'Add Other Equipment')}
                                    </Label>
                                    <div className="flex gap-2">
                                        <Select
                                            onValueChange={(value) => {
                                                const equip = otherResources.find((e: Resource) => e.id.toString() === value);
                                                if (equip) {
                                                    handleAddResource(equip.id.toString(), equip.kind, equip.code);
                                                }
                                            }}
                                        >
                                            <SelectTrigger className="bg-background flex-1">
                                                <SelectValue placeholder={t('operationPlan.edit.selectEquipment', 'Select equipment')} />
                                            </SelectTrigger>
                                            <SelectContent className="bg-background z-[200]">
                                                {otherResources.map((equip: Resource) => (
                                                    <SelectItem
                                                        key={equip.id}
                                                        value={equip.id.toString()}
                                                        disabled={assignedResources.some((r) => r.resourceId === equip.id.toString())}
                                                    >
                                                        {equip.code} - {equip.description}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            )}

                            {/* Add Staff */}
                            <div className="space-y-2">
                                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Users className="h-3 w-3" />
                                    {t('operationPlan.edit.addStaff', 'Add Staff')}
                                </Label>
                                <div className="flex gap-2">
                                    <Select
                                        onValueChange={(value) => {
                                            const staff = activeStaff.find((s: any) => s.id.toString() === value);
                                            if (staff) {
                                                handleAddResource(staff.id.toString(), 'Staff', staff.shortName || staff.email);
                                            }
                                        }}
                                        disabled={activeStaff.length === 0}
                                    >
                                        <SelectTrigger className="bg-background flex-1">
                                            <SelectValue placeholder={activeStaff.length === 0 ? t('operationPlan.edit.noStaff', 'No active staff available') : t('operationPlan.edit.selectStaff', 'Select staff member')} />
                                        </SelectTrigger>
                                        <SelectContent className="bg-background z-[200]">
                                            {activeStaff.map((staff: any) => (
                                                <SelectItem
                                                    key={staff.id}
                                                    value={staff.id.toString()}
                                                    disabled={assignedResources.some((r) => r.resourceId === staff.id.toString())}
                                                >
                                                    {staff.shortName} - {staff.email}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Add Storage Area */}
                            <div className="space-y-2">
                                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {t('operationPlan.edit.addStorageArea', 'Add Storage Area')}
                                </Label>
                                <div className="flex gap-2">
                                    <Select
                                        onValueChange={(value) => {
                                            const area = activeStorageAreas.find((sa: any) => sa.id.toString() === value);
                                            if (area) {
                                                handleAddResource(area.id.toString(), 'StorageArea', area.location || area.id);
                                            }
                                        }}
                                        disabled={activeStorageAreas.length === 0}
                                    >
                                        <SelectTrigger className="bg-background flex-1">
                                            <SelectValue placeholder={activeStorageAreas.length === 0 ? t('operationPlan.edit.noStorageAreas', 'No active storage areas available') : t('operationPlan.edit.selectStorageArea', 'Select storage area')} />
                                        </SelectTrigger>
                                        <SelectContent className="bg-background z-[200]">
                                            {activeStorageAreas.map((area: any) => (
                                                <SelectItem
                                                    key={area.id}
                                                    value={area.id.toString()}
                                                    disabled={assignedResources.some((r) => r.resourceId === area.id.toString())}
                                                >
                                                    {area.location || area.id} ({area.type}) - {area.currentOccupancyTEU}/{area.maxCapacityTEU} TEU
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Remarks */}
                    <div className="space-y-1.5">
                        <Label htmlFor="remarks">{t('operationPlan.edit.remarks', 'Remarks')}</Label>
                        <Textarea
                            id="remarks"
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                            rows={2}
                            placeholder={t('operationPlan.edit.remarksPlaceholder', 'Optional notes about this task...')}
                        />
                    </div>

                    {/* Change Reason (Required) */}
                    <div className="space-y-1.5 border-t pt-4">
                        <Label htmlFor="changeReason" className="text-primary font-medium">
                            {t('operationPlan.edit.changeReason', 'Reason for Change')} *
                        </Label>
                        <Textarea
                            id="changeReason"
                            value={changeReason}
                            onChange={(e) => setChangeReason(e.target.value)}
                            placeholder={t('operationPlan.edit.changeReasonPlaceholder', 'e.g., Crane malfunction, schedule adjustment...')}
                            rows={2}
                            className="border-primary/50"
                        />
                        <p className="text-xs text-muted-foreground">
                            {t('operationPlan.edit.changeReasonHelp', 'This will be recorded in the change history for audit purposes.')}
                        </p>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-2 pt-2 border-t">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            {t('common.cancel')}
                        </Button>
                        <Button
                            onClick={handleSave}
                            disabled={isLoading || !changeReason.trim()}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            {t('common.save')}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
