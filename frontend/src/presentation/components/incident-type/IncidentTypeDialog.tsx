import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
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
import { Switch } from '@/presentation/components/ui/switch';
import {
    IncidentType,
    IncidentSeverity,
    SEVERITY_OPTIONS
} from '@/domain/incident-type/entities/IncidentType';
import { 
    useCreateIncidentType, 
    useUpdateIncidentType, 
    useNextIncidentTypeCode,
    useIncidentTypes
} from '@/modules/incident-type';

interface IncidentTypeDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    incidentType?: IncidentType | null;
}

interface TypeFormData {
    code: string;
    name: string;
    description: string;
    severity: IncidentSeverity;
    parentId: string;
    isActive: boolean;
}

export function IncidentTypeDialog({ open, onOpenChange, incidentType }: IncidentTypeDialogProps) {
    const { t } = useTranslation();
    const { create } = useCreateIncidentType();
    const { update } = useUpdateIncidentType();
    const { code: nextCode } = useNextIncidentTypeCode();
    const { incidentTypes: allTypes } = useIncidentTypes({ isActive: true });
    const isEditing = !!incidentType;

    const form = useForm<TypeFormData>({
        defaultValues: {
            code: '',
            name: '',
            description: '',
            severity: 'Minor',
            parentId: '',
            isActive: true,
        },
    });

    useEffect(() => {
        if (open) {
            if (incidentType) {
                form.reset({
                    code: incidentType.code,
                    name: incidentType.name,
                    description: incidentType.description,
                    severity: incidentType.severity,
                    parentId: incidentType.parentId || '',
                    isActive: incidentType.isActive,
                });
            } else {
                form.reset({
                    code: nextCode || '',
                    name: '',
                    description: '',
                    severity: 'Minor',
                    parentId: '',
                    isActive: true,
                });
            }
        }
    }, [open, incidentType, form, nextCode]);

    const onSubmit = async (data: TypeFormData) => {
        // Validate code format
        const codeRegex = /^T-INC\d{3}$/;
        if (!codeRegex.test(data.code)) {
            form.setError('code', {
                type: 'manual',
                message: t('incidentType.validation.codeFormat', 'Code must follow the pattern T-INC followed by 3 digits (e.g., T-INC001)')
            });
            return;
        }

        try {
            if (isEditing) {
                await update(incidentType!.id, {
                    name: data.name,
                    description: data.description,
                    severity: data.severity,
                    parentId: data.parentId || null,
                    isActive: data.isActive,
                });
            } else {
                await create({
                    code: data.code.toUpperCase(),
                    name: data.name,
                    description: data.description,
                    severity: data.severity,
                    parentId: data.parentId || undefined,
                });
            }
            onOpenChange(false);
        } catch (error: any) {
            // Error is already handled in the hook
            console.error('Failed to save incident type:', error);
        }
    };

    // Filter out current type and its descendants to prevent circular references
    const getAvailableParentTypes = () => {
        if (!allTypes) return [];
        
        if (!isEditing) {
            return allTypes.filter(t => t.isActive);
        }

        // When editing, exclude the current type and its children
        const excludeIds = new Set<string>([incidentType!.id]);
        
        const findDescendants = (parentId: string) => {
            allTypes.forEach(t => {
                if (t.parentId === parentId && !excludeIds.has(t.id)) {
                    excludeIds.add(t.id);
                    findDescendants(t.id);
                }
            });
        };

        findDescendants(incidentType!.id);
        
        return allTypes.filter(t => !excludeIds.has(t.id) && t.isActive);
    };

    const availableParentTypes = getAvailableParentTypes();

    return (
        <EntityDialog
            open={open}
            onOpenChange={onOpenChange}
            form={form}
            onSubmit={onSubmit}
            title={isEditing
                ? t('incidentType.dialog.editTitle', 'Edit Incident Type')
                : t('incidentType.dialog.createTitle', 'New Incident Type')
            }
            description={isEditing
                ? t('incidentType.dialog.editDescription', 'Update the incident type details.')
                : t('incidentType.dialog.createDescription', 'Create a new incident type for classification of operational disruptions.')
            }
        >
            <FormFieldSet legend={t('incidentType.sections.basic', 'Basic Information')}>
                <div className="grid grid-cols-2 gap-4">
                    <FormInputField
                        control={form.control}
                        name="code"
                        label={t('incidentType.fields.code', 'Code')}
                        placeholder="T-INC001"
                        disabled={isEditing}
                        required
                    />
                    <FormField
                        control={form.control}
                        name="severity"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('incidentType.fields.severity', 'Severity')} *</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder={t('common.select', 'Select...')} />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent className="bg-background z-[200]">
                                        {SEVERITY_OPTIONS.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {t(`incidentType.severity.${option.value}`, option.label)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                <FormInputField
                    control={form.control}
                    name="name"
                    label={t('incidentType.fields.name', 'Name')}
                    placeholder={t('incidentType.fields.namePlaceholder', 'e.g., Fog, Crane Malfunction, Security Alert')}
                    required
                />
                <FormInputField
                    control={form.control}
                    name="description"
                    label={t('incidentType.fields.description', 'Description')}
                    placeholder={t('incidentType.fields.descriptionPlaceholder', 'Detailed description of this incident type...')}
                    rows={3}
                    required
                />
            </FormFieldSet>

            <FormFieldSet legend={t('incidentType.sections.hierarchy', 'Hierarchy')}>
                <FormField
                    control={form.control}
                    name="parentId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('incidentType.fields.parentType', 'Parent Type')}</FormLabel>
                            <Select 
                                onValueChange={(value) => field.onChange(value === 'none' ? '' : value)} 
                                value={field.value || 'none'}
                            >
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder={t('incidentType.fields.parentTypePlaceholder', 'None (Top-level type)')} />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent className="bg-background z-[200]">
                                    <SelectItem value="none">
                                        {t('incidentType.fields.parentTypePlaceholder', 'None (Top-level type)')}
                                    </SelectItem>
                                    {availableParentTypes.map(type => (
                                        <SelectItem key={type.id} value={type.id}>
                                            {type.code} - {type.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <div className="text-sm text-muted-foreground">
                                {t('incidentType.fields.parentTypeDescription', 'Optional: Select a parent type to create a hierarchical structure (e.g., "Fog" under "Environmental Conditions")')}
                            </div>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </FormFieldSet>

            {isEditing && (
                <FormFieldSet legend={t('incidentType.sections.status', 'Status')}>
                    <FormField
                        control={form.control}
                        name="isActive"
                        render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                    <FormLabel className="text-base">
                                        {t('incidentType.fields.isActive', 'Active')}
                                    </FormLabel>
                                    <div className="text-sm text-muted-foreground">
                                        {t('incidentType.fields.isActiveDescription', 'Inactive incident types will not be available for selection.')}
                                    </div>
                                </div>
                                <FormControl>
                                    <Switch
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                    />
                                </FormControl>
                            </FormItem>
                        )}
                    />
                </FormFieldSet>
            )}

            <FormActions
                isSubmitting={false}
                onCancel={() => onOpenChange(false)}
                submitText={isEditing
                    ? t('common.save', 'Save')
                    : t('common.create', 'Create')
                }
            />
        </EntityDialog>
    );
}

