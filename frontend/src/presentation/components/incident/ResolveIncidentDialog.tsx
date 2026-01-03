import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { FormInputField } from '@/presentation/components/shared/FormFields';
import { Incident } from '@/domain/incident/entities/Incident';
import { useIncidentMutations } from '@/presentation/hooks/incident/useIncidents';

interface ResolveIncidentDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    incident: Incident | null;
    onSuccess?: () => void;
}

interface ResolveIncidentFormData {
    endTime: string;
}

export function ResolveIncidentDialog({ open, onOpenChange, incident, onSuccess }: ResolveIncidentDialogProps) {
    const { t } = useTranslation();
    const { updateIncident } = useIncidentMutations();

    const form = useForm<ResolveIncidentFormData>({
        defaultValues: {
            endTime: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
        },
    });

    const onSubmit = async (data: ResolveIncidentFormData) => {
        if (!incident) return;

        try {
            await updateIncident.mutateAsync({
                id: incident.id,
                data: {
                    status: 'Resolved',
                    endTime: new Date(data.endTime),
                }
            });
            onOpenChange(false);
            onSuccess?.();
            form.reset();
        } catch (error) {
            console.error('Failed to resolve incident:', error);
        }
    };

    const isLoading = updateIncident.isPending;

    return (
        <EntityDialog
            open={open}
            onOpenChange={onOpenChange}
            title={t('incident.resolve.title', 'Resolve Incident')}
            form={form}
            onSubmit={onSubmit}
        >
            <div className="space-y-4 py-4">
                <p className="text-sm text-muted-foreground">
                    {t('incident.resolve.description', 'Please confirm the resolution time for this incident.')}
                </p>

                <FormInputField
                    control={form.control}
                    name="endTime"
                    label={t('incident.form.endTime', 'Resolution Time')}
                    type="datetime-local"
                    required
                    disabled={isLoading}
                    min={incident?.startTime ? format(new Date(incident.startTime), "yyyy-MM-dd'T'HH:mm") : undefined}
                />
            </div>

            <FormActions
                isSubmitting={isLoading}
                onCancel={() => onOpenChange(false)}
                submitText={t('incident.actions.resolve', 'Resolve')}
            />
        </EntityDialog>
    );
}
