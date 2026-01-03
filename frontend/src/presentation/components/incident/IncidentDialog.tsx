import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import {
    FormField,
    FormItem,
    FormLabel,
    FormControl,
    FormMessage,
} from '@/presentation/components/ui/form';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/presentation/components/ui/select';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/presentation/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/presentation/components/ui/popover"
import { Button } from '@/presentation/components/ui/button';
import { Badge } from '@/presentation/components/ui/badge';
import { Incident, IncidentSeverity, IncidentStatus } from '@/domain/incident/entities/Incident';
import { useIncidentMutations } from '@/presentation/hooks/incident/useIncidents';
import { useVesselVisitExecutionList } from '@/presentation/hooks/vessel-visit-execution/useVesselVisitExecution';
import { ChevronsUpDown, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

interface IncidentDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    incident?: Incident | null; // If null, creating new
    onSuccess?: () => void;
}

interface IncidentFormData {
    title: string;
    description: string;
    severity: IncidentSeverity;
    status: IncidentStatus;
    startTime: string;
    endTime: string;
    incidentTypeId: string;
    affectedVVEs: string[];
}

export function IncidentDialog({ open, onOpenChange, incident, onSuccess }: IncidentDialogProps) {
    const { t } = useTranslation();
    const { createIncident, updateIncident } = useIncidentMutations();
    const isEditing = !!incident;

    // Load VVEs for selection
    const { vves } = useVesselVisitExecutionList();

    const form = useForm<IncidentFormData>({
        defaultValues: {
            title: '',
            description: '',
            severity: 'Minor',
            status: 'Active',
            startTime: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
            endTime: '',
            incidentTypeId: 'general',
            affectedVVEs: [],
        },
    });

    const [vveOpen, setVveOpen] = useState(false);

    // Sync state for editing
    useEffect(() => {
        if (open) {
            if (incident) {
                form.reset({
                    title: incident.title,
                    description: incident.description,
                    severity: incident.severity,
                    status: incident.status,
                    startTime: format(new Date(incident.startTime), "yyyy-MM-dd'T'HH:mm"),
                    endTime: incident.endTime ? format(new Date(incident.endTime), "yyyy-MM-dd'T'HH:mm") : '',
                    incidentTypeId: incident.incidentTypeId || 'general',
                    affectedVVEs: incident.affectedVVEs || [],
                });
            } else {
                form.reset({
                    title: '',
                    description: '',
                    severity: 'Minor',
                    status: 'Active',
                    startTime: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
                    endTime: '',
                    incidentTypeId: 'general',
                    affectedVVEs: [],
                });
            }
        }
    }, [open, incident, form]);

    const onSubmit = async (data: IncidentFormData) => {
        // Validation
        const incidentStart = new Date(data.startTime);
        const incidentEnd = data.endTime ? new Date(data.endTime) : null;

        if (incidentEnd && incidentStart > incidentEnd) {
            form.setError('endTime', {
                type: 'manual',
                message: t('incident.validation.endBeforeStart', 'End time cannot be before start time')
            });
            return;
        }

        // Calculate global constraints (Union of VVEs)
        let minStart: Date | null = null;
        let maxEnd: Date | null = null;

        if (data.affectedVVEs.length > 0) {
            for (const vveId of data.affectedVVEs) {
                const vve = vves?.find(v => v.id === vveId);
                if (!vve) continue;
                if (vve.actualArrivalTime) {
                    const arr = new Date(vve.actualArrivalTime);
                    if (!minStart || arr < minStart) minStart = arr;
                }
                if (vve.actualDepartureTime) {
                    const dep = new Date(vve.actualDepartureTime);
                    if (!maxEnd || dep > maxEnd) maxEnd = dep;
                }
            }

            // Validate against global bounds
            if (minStart && incidentStart < minStart) {
                form.setError('startTime', {
                    type: 'manual',
                    message: t('incident.validation.startBeforeVve', 'Incident cannot start before the earliest VVE arrival')
                });
                return;
            }

            if (maxEnd && incidentEnd && incidentEnd > maxEnd) {
                form.setError('endTime', {
                    type: 'manual',
                    message: t('incident.validation.endAfterVve', 'Incident cannot end after the latest VVE departure')
                });
                return;
            }
        }

        try {
            if (isEditing && incident) {
                await updateIncident.mutateAsync({
                    id: incident.id,
                    data: {
                        title: data.title,
                        description: data.description,
                        severity: data.severity,
                        status: data.status,
                        endTime: data.status === 'Active' ? undefined : (data.endTime ? new Date(data.endTime) : undefined),
                        affectedVVEs: data.affectedVVEs,
                        incidentTypeId: data.incidentTypeId,
                    }
                });
            } else {
                await createIncident.mutateAsync({
                    incidentTypeId: data.incidentTypeId,
                    title: data.title,
                    description: data.description,
                    severity: data.severity,
                    startTime: new Date(data.startTime),
                    affectedVVEs: data.affectedVVEs,
                    scope: 'Specific',
                    // user info injected by service/hook
                });
            }
            onOpenChange(false);
            onSuccess?.();
            form.reset();
        } catch (error) {
            console.error('Failed to save incident:', error);
        }
    };

    const toggleVVE = (vveId: string) => {
        const current = form.getValues('affectedVVEs');
        const updated = current.includes(vveId)
            ? current.filter(id => id !== vveId)
            : [...current, vveId];
        form.setValue('affectedVVEs', updated, { shouldDirty: true });
    };

    const removeVVE = (vveId: string) => {
        const current = form.getValues('affectedVVEs');
        form.setValue('affectedVVEs', current.filter(id => id !== vveId), { shouldDirty: true });
    };

    const isLoading = createIncident.isPending || updateIncident.isPending;
    const affectedVVEs = form.watch('affectedVVEs');

    // Calculate min/max dates based on selected VVEs (Union)
    const dateConstraints = affectedVVEs.reduce((acc, vveId) => {
        const vve = vves?.find(v => v.id === vveId);
        if (!vve) return acc;

        if (vve.actualArrivalTime) {
            const arr = vve.actualArrivalTime;
            // Earliest arrival is the real start limit
            if (!acc.min || arr < acc.min) {
                acc.min = arr;
            }
        }
        if (vve.actualDepartureTime) {
            const dep = vve.actualDepartureTime;
            // Latest departure is the real end limit
            if (!acc.max || dep > acc.max) {
                acc.max = dep;
            }
        }
        return acc;
    }, { min: '', max: '' } as { min: string, max: string });

    // Format for input - HTML5 datetime-local expects "YYYY-MM-DDThh:mm"
    const formattedConstraints = {
        min: dateConstraints.min ? format(new Date(dateConstraints.min), "yyyy-MM-dd'T'HH:mm") : undefined,
        max: dateConstraints.max ? format(new Date(dateConstraints.max), "yyyy-MM-dd'T'HH:mm") : undefined
    };

    // Force re-render when constraints change to ensure browser picks up min/max
    useEffect(() => {
        // This is a side-effect to ensure the input sees the new constraints
    }, [formattedConstraints.min, formattedConstraints.max]);

    return (
        <EntityDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? t('incident.edit', 'Edit Incident') : t('incident.create', 'Report Incident')}
            form={form}
            onSubmit={onSubmit}
        >
            <FormFieldSet legend={t('incident.form.sections.details', 'Details')}>
                <FormInputField
                    control={form.control}
                    name="title"
                    label={t('incident.form.title', 'Title')}
                    placeholder={t('incident.form.titlePlaceholder', 'Short summary of the incident')}
                    required
                    disabled={isLoading}
                />

                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="incidentTypeId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('incident.form.incidentType', 'Incident Type')}</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value} disabled={isLoading}>
                                    <FormControl>
                                        <SelectTrigger className="bg-white">
                                            <SelectValue />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent className="bg-white">
                                        <SelectItem value="general">{t('incident.types.general', 'General')}</SelectItem>
                                        <SelectItem value="safety">{t('incident.types.safety', 'Safety')}</SelectItem>
                                        <SelectItem value="security">{t('incident.types.security', 'Security')}</SelectItem>
                                        <SelectItem value="equipment">{t('incident.types.equipment', 'Equipment Failure')}</SelectItem>
                                        <SelectItem value="vessel">{t('incident.types.vessel', 'Vessel Issue')}</SelectItem>
                                        <SelectItem value="pollution">{t('incident.types.pollution', 'Pollution')}</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="severity"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('incident.form.severity', 'Severity')}</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value} disabled={isLoading}>
                                    <FormControl>
                                        <SelectTrigger className="bg-white">
                                            <SelectValue />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent className="bg-white">
                                        <SelectItem value="Minor">{t('incident.severity.Minor', 'Minor')}</SelectItem>
                                        <SelectItem value="Major">{t('incident.severity.Major', 'Major')}</SelectItem>
                                        <SelectItem value="Critical">{t('incident.severity.Critical', 'Critical')}</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="affectedVVEs"
                    render={() => (
                        <FormItem className="space-y-2 flex flex-col">
                            <FormLabel>{t('incident.form.affectedVVEs', 'Affected VVEs')}</FormLabel>
                            <FormControl>
                                <Popover open={vveOpen} onOpenChange={setVveOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            aria-expanded={vveOpen}
                                            className="w-full justify-between bg-white font-normal"
                                            type="button"
                                        >
                                            {affectedVVEs.length > 0
                                                ? `${affectedVVEs.length} selected`
                                                : t('incident.form.selectVVEs', 'Select VVEs...')}
                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-full p-0 bg-white" align="start">
                                        <Command>
                                            <CommandInput placeholder="Search VVE..." />
                                            <CommandList>
                                                <CommandEmpty>{t('incident.form.noVVEsFound', 'No VVEs found.')}</CommandEmpty>
                                                <CommandGroup>
                                                    {(vves || []).map((vve) => (
                                                        <CommandItem
                                                            key={vve.id}
                                                            value={vve.vesselIdentifier + ' ' + vve.id}
                                                            onSelect={() => toggleVVE(vve.id)}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    affectedVVEs.includes(vve.id) ? "opacity-100" : "opacity-0"
                                                                )}
                                                            />
                                                            {vve.vesselIdentifier} <span className="text-muted-foreground ml-1 text-xs">({vve.id.substring(0, 8)})</span>
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </FormControl>
                            {affectedVVEs.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {affectedVVEs.map(vveId => {
                                        const vve = vves.find(v => v.id === vveId);
                                        return (
                                            <Badge key={vveId} variant="secondary" className="flex items-center gap-1 bg-secondary text-secondary-foreground">
                                                {vve ? vve.vesselIdentifier : vveId.substring(0, 8)}
                                                <button onClick={() => removeVVE(vveId)} className="ml-1 hover:text-destructive" type="button">
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </Badge>
                                        );
                                    })}
                                </div>
                            )}
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {isEditing && (
                    <FormField
                        control={form.control}
                        name="status"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('incident.form.status', 'Status')}</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value} disabled={isLoading}>
                                    <FormControl>
                                        <SelectTrigger className="bg-white">
                                            <SelectValue />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent className="bg-white">
                                        <SelectItem value="Active">{t('incident.status.Active', 'Active')}</SelectItem>
                                        <SelectItem value="Resolved">{t('incident.status.Resolved', 'Resolved')}</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}

                <FormInputField
                    control={form.control}
                    name="description"
                    label={t('incident.form.description', 'Description')}
                    placeholder={t('incident.form.descriptionPlaceholder', 'Detailed description...')}
                    rows={4}
                    disabled={isLoading}
                />

                <div className="grid grid-cols-2 gap-4">
                    <FormInputField
                        control={form.control}
                        name="startTime"
                        label={t('incident.form.startTime', 'Start Time')}
                        type="datetime-local"
                        required
                        disabled={isLoading}
                        min={formattedConstraints.min}
                        max={formattedConstraints.max}
                    />
                    {isEditing && (
                        <FormInputField
                            control={form.control}
                            name="endTime"
                            label={t('incident.form.endTime', 'End Time (Resolution)')}
                            type="datetime-local"
                            disabled={isLoading}
                            min={form.watch('startTime') || formattedConstraints.min}
                            max={formattedConstraints.max}
                        />
                    )}
                </div>
            </FormFieldSet>

            <FormActions
                isSubmitting={isLoading}
                onCancel={() => onOpenChange(false)}
                submitText={t('common.save')}
            />
        </EntityDialog>
    );
}
