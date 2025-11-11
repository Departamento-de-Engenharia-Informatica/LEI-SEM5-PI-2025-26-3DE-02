import { Dock, dockService } from '@/services/dockService';
import { useEntityForm } from '@/hooks/useEntityForm';
import { dockSchema, dockDefaultValues } from '@/schemas/dockSchema';
import { EntityDialog } from '@/components/shared/EntityDialog';
import { FormInputField, FormFieldSet } from '@/components/shared/FormFields';
import { FormActions } from '@/components/shared/FormActions';
import { FormComboboxField } from '@/components/shared/FormComboboxField';
import { useMemo } from 'react';
import { useEntitySelect } from '@/hooks/useEntitySelect';
import { vesselTypeService } from '@/services/vesselTypeService';

interface DockFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dock?: Dock | null;
}

export function DockFormDialog({ open, onOpenChange, dock }: DockFormDialogProps) {
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: dockSchema,
    defaultValues: dockDefaultValues,
    entity: dock,
    service: dockService,
    queryKey: 'docks',
    entityName: 'Dock',
    onSuccess: () => onOpenChange(false),
    open,
  });

  const { data: vesselTypes, isLoading: isLoading } = useEntitySelect({
    fetchFn: vesselTypeService.getAll,
    enabled: open,
  });

  const vesselTypeOptions = useMemo(
    () =>
      vesselTypes
        .filter((type) => type.id !== undefined)
        .map((type) => ({
          value: type.id!,
          label: type.name || String(type.id),
          searchTerms: [String(type.id), type.name || '', type.description || ''].filter(Boolean),
        })) || [],
    [vesselTypes],
  );

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={dock ? 'Edit Dock' : 'Create Dock'}
      description={dock ? 'Update dock details' : 'Enter details to register a new dock'}
      form={form}
      onSubmit={handleSubmit}
    >
      <FormInputField
        control={form.control}
        name="name"
        label="Name"
        required
        disabled={isSubmitting}
      />

      <FormFieldSet legend="Location" className="bg-gray-50">
        <div className="grid grid-cols-2 gap-4">
          <FormInputField
            control={form.control}
            name="terminal"
            label="Terminal"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="berth"
            label="Berth"
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <FormInputField
            control={form.control}
            name="x"
            label="X Coordinate"
            type="number"
            step="0"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="y"
            label="Y Coordinate"
            type="number"
            step="0"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="z"
            label="Z Coordinate"
            type="number"
            step="0"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      <FormFieldSet legend="Specifications">
        <div className="grid grid-cols-3 gap-4">
          <FormInputField
            control={form.control}
            name="length"
            label="Length (m)"
            type="number"
            step="0.01"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="depth"
            label="Depth (m)"
            type="number"
            step="0.01"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="maxDraft"
            label="Max Draft (m)"
            type="number"
            step="0.01"
            required
            disabled={isSubmitting}
          />
        </div>

        <FormInputField
          control={form.control}
          name="numberOfSTSCranes"
          label="Number Of STS Cranes"
          type="number"
          step="1"
          required
          disabled={isSubmitting}
        />
      </FormFieldSet>

      <FormComboboxField
        control={form.control}
        name={"allowedVesselTypeIds"}
        label={"Allowed Vessel Types"}
        options={vesselTypeOptions}
        placeholder={"Select Vessel Types"}
        searchPlaceholder={"Search by name or description..."}
        isLoading={isLoading}
        loadingText={"Loading vessel types..."}
        disabled={isSubmitting}
      />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={dock ? 'Save Changes' : 'Create Dock'}
      />
    </EntityDialog>
  );
}