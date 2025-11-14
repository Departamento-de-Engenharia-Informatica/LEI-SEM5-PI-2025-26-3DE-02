import { Resource, ResourceKind, resourceService } from '@/services/resourceService';
import { useEntityForm } from '@/presentation/hooks/useEntityForm';
import { resourceDefaultValues, resourceSchema, ResourceFormValues } from '@/schemas/resourceSchema';
import { useEffect, useState } from 'react';
import { Qualification, qualificationService } from '@/services/qualificationService';
import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { FormFieldSet, FormInputField } from '@/presentation/components/shared/FormFields';
import { Popover, PopoverContent, PopoverTrigger } from '@/presentation/components/ui/popover';
import { Button } from '@/presentation/components/ui/button';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/presentation/components/ui/command';
import { Badge } from '@/presentation/components/ui/badge';
import { FormActions } from '@/presentation/components/shared/FormActions';

interface ResourceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resource?: Resource | null;
}

// Parse operational capacity string from backend to individual fields
const parseOperationalCapacity = (capacity: string, kind: ResourceKind) => {
  if (!capacity) return {};

  try {
    switch (kind) {
      case 'Crane_Fixed':
      case 'Crane_Mobile': {
        // Format: "30 containers/hour"
        const match = capacity.match(/(\d+)\s*containers?\/hour/i);
        if (match) {
          return { containersPerHour: parseInt(match[1], 10) };
        }
        break;
      }
      case 'Truck': {
        // Format: "5 containers/trip, 60 km/h"
        const tripMatch = capacity.match(/(\d+)\s*containers?\/trip/i);
        const speedMatch = capacity.match(/(\d+)\s*km\/h/i);

        const result: any = {};
        if (tripMatch) {
          result.containersPerTrip = parseInt(tripMatch[1], 10);
        }
        if (speedMatch) {
          result.averageSpeedKmPerHour = parseInt(speedMatch[1], 10);
        }

        if (Object.keys(result).length > 0) {
          return result;
        }
        break;
      }
      case 'Other':
      default:
        // For Other or unknown formats, treat as description
        return { capacityDescription: capacity };
    }

    // If no pattern matched, treat as description
    return { capacityDescription: capacity };
  } catch {
    return { capacityDescription: capacity };
  }
};

// Transform Resource from backend to form format
const transformEntity = (entity: Partial<Resource>): ResourceFormValues => {
  const capacityData = entity.operationalCapacity && entity.kind
    ? parseOperationalCapacity(entity.operationalCapacity, entity.kind)
    : {};

  return {
    id: entity.id,
    code: entity.code || '',
    description: entity.description || '',
    kind: entity.kind || 'Other',
    assignedArea: entity.assignedArea || '',
    setupTimeMinutes: entity.setupTimeMinutes || 0,
    requiredQualificationCodes: entity.requiredQualificationCodes || [],
    containersPerHour: (capacityData as any).containersPerHour,
    containersPerTrip: (capacityData as any).containersPerTrip,
    averageSpeedKmPerHour: (capacityData as any).averageSpeedKmPerHour,
    capacityDescription: (capacityData as any).capacityDescription || '',
  };
};

export function ResourceFormDialog({ open, onOpenChange, resource }: ResourceFormDialogProps) {
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: resourceSchema,
    defaultValues: resourceDefaultValues,
    entity: resource,
    service: resourceService,
    queryKey: 'resources',
    entityName: 'Resource',
    onSuccess: () => onOpenChange(false),
    open,
    transformEntity,
  });

  const [allQualifications, setAllQualifications] = useState<Qualification[]>([]);
  const [isLoadingQualifications, setIsLoadingQualifications] = useState(false);

  useEffect(() => {
    let mounted = true;
    setIsLoadingQualifications(true);
    void qualificationService
      .getAll()
      .then((data) => {
        if (mounted) setAllQualifications(data);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoadingQualifications(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const selectedQualifications: string[] = form.watch('requiredQualificationCodes') || [];
  const availableQualifications = allQualifications.filter(
    (q) => !selectedQualifications.includes(q.code),
  );

  const addQualificationToForm = (code: string) => {
    const current = form.getValues('requiredQualificationCodes') || [];
    if (!current.includes(code)) {
      form.setValue('requiredQualificationCodes', [...current, code], { shouldValidate: true });
    }
  };

  const removeQualificationFromForm = (code: string) => {
    const current = form.getValues('requiredQualificationCodes') || [];
    form.setValue(
      'requiredQualificationCodes',
      current.filter((c: string) => c !== code),
      { shouldValidate: true },
    );
  };

  const renderFormFields = (kind: ResourceKind) => {
    switch (kind) {
      case 'Truck':
        return (
          <FormFieldSet legend="Operational Capacity">
            <FormInputField
              control={form.control}
              name="containersPerTrip"
              label="Containers Per Trip"
              type="number"
              required
              disabled={isSubmitting}
            />
            <FormInputField
              control={form.control}
              name="averageSpeedKmPerHour"
              label="Average Speed (km/h)"
              type="number"
              required
              disabled={isSubmitting}
            />
          </FormFieldSet>
        );
      case 'Crane_Fixed':
      case 'Crane_Mobile':
        return (
          <FormFieldSet legend="Operational Capacity">
            <FormInputField
              control={form.control}
              name="containersPerHour"
              label="Containers Per Hour"
              type="number"
              required
              disabled={isSubmitting}
            />
          </FormFieldSet>
        );
      case 'Other':
        return (
          <FormFieldSet legend="Operational Capacity">
            <FormInputField
              control={form.control}
              name="capacityDescription"
              label="Capacity Description"
              required
              disabled={isSubmitting}
            />
          </FormFieldSet>
        );
    }
  };

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={resource ? 'Edit Resource' : 'Create Resource'}
      description={
        resource ? 'Update resource details' : 'Enter details to register a new resource'
      }
      form={form}
      onSubmit={handleSubmit}
    >

      <FormFieldSet legend="General Info">
        {!resource && (
          <FormInputField
            control={form.control}
            name="code"
            label="Code"
            type="text"
            required
            disabled={isSubmitting}
          />
        )}
        <FormInputField
          control={form.control}
          name="description"
          label="Description"
          required
          rows={2}
          disabled={isSubmitting}
        />
      </FormFieldSet>

      <div className="grid grid-cols-2 gap-4">
        <FormInputField
          control={form.control}
          name="assignedArea"
          label="Assigned Area"
          disabled={isSubmitting}
        />

        <FormInputField
          control={form.control}
          name="setupTimeMinutes"
          label="Setup Time (min)"
          type="number"
          required
          disabled={isSubmitting}
        />
      </div>

      <FormFieldSet legend="Resource Type">
        <label className="block text-sm font-medium mb-2">Kind *</label>
        <select
          {...form.register('kind')}
          className="w-full px-3 py-2 border rounded-md bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
          disabled={isSubmitting || !!resource}
          aria-label="Kind"
          required
        >
          <option value="">Select the kind of Resource...</option>
          <option value="Truck">Truck</option>
          <option value="Crane_Fixed">Crane (Fixed)</option>
          <option value="Crane_Mobile">Crane (Mobile)</option>
          <option value="Other">Other</option>
        </select>
        {resource && (
          <p className="text-xs text-muted-foreground mt-1">
            Resource type cannot be changed after creation
          </p>
        )}
      </FormFieldSet>

      {renderFormFields(form.watch('kind'))}

      <FormFieldSet legend="Qualifications">
        <div className="space-y-3">
          <div className="flex gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-between bg-white h-10"
                  disabled={isLoadingQualifications || availableQualifications.length === 0}
                >
                  {isLoadingQualifications
                    ? 'Loading qualifications...'
                    : availableQualifications.length === 0
                    ? 'No qualifications available'
                    : 'Select a Qualification'}
                  <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 shrink-0" />
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-full bg-white">
                <Command>
                  <CommandInput placeholder="Search by code or name..." />
                  <CommandList>
                    <CommandEmpty>No qualification found.</CommandEmpty>
                    <CommandGroup>
                      {availableQualifications.map((q) => (
                        <CommandItem
                          key={q.code}
                          value={q.code}
                          onSelect={(val) => addQualificationToForm(String(val))}
                        >
                          <Check
                            className={q.code ? 'mr-2 h-4 w-4 opacity-0' : 'mr-2 h-4 w-4 opacity-0'}
                          />
                          {q.name} ({q.code})
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border rounded-md">
              {!selectedQualifications || selectedQualifications.length === 0 ? (
                <span className="text-sm text-muted-foreground p-2">
                  No qualifications selected
                </span>
              ) : (
                selectedQualifications.map((code) => {
                  const q = allQualifications.find((x) => x.code === code);
                  return (
                    <Badge
                      key={code}
                      variant="secondary"
                      className="gap-1 text-sm px-3 py-1 font-semibold bg-blue-100 text-blue-900 hover:bg-blue-200 rounded-lg"
                    >
                      {q?.name || code}
                      <button
                        type="button"
                        onClick={() => removeQualificationFromForm(code)}
                        className="ml-1 hover:text-destructive"
                        aria-label="Remove qualification"
                        disabled={isSubmitting}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </FormFieldSet>
      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={resource ? 'Save Changes' : 'Create Resource'}
      />
    </EntityDialog>
  );
}