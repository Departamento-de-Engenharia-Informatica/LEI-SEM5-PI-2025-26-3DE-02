import { useCallback, useMemo } from 'react';
import { vesselRecordSchema, VesselRecordDefaultValues } from '@/schemas/vesselRecordSchema';
import { VesselRecord, vesselRecordService } from '@/services/vesselRecordService';
import { vesselTypeService } from '@/services/vesselTypeService';
import { useEntityForm } from '@/hooks/useEntityForm';
import { useEntitySelect } from '@/hooks/useEntitySelect';
import { EntityDialog } from '@/components/shared/EntityDialog';
import { FormInputField, FormFieldSet } from '@/components/shared/FormFields';
import { FormComboboxField } from '@/components/shared/FormComboboxField';
import { FormActions } from '@/components/shared/FormActions';

interface VesselRecordFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vesselRecord?: VesselRecord | null;
}

export function VesselRecordFormDialog({
  open,
  onOpenChange,
  vesselRecord,
}: VesselRecordFormDialogProps) {
  const transformEntity = useCallback((vesselRecord: any) => {
    const imoDigits = vesselRecord.imoNumber?.replace(/^IMO\s*/, '').substring(0, 6) || '';
    return { ...vesselRecord, imoNumber: imoDigits };
  }, []);

  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: vesselRecordSchema,
    defaultValues: VesselRecordDefaultValues,
    entity: vesselRecord,
    service: vesselRecordService,
    queryKey: 'vesselRecords',
    entityName: 'Vessel Record',
    onSuccess: () => onOpenChange(false),
    open,
    transformEntity,
  });

  const { data: vesselTypes, isLoading: isLoadingTypes } = useEntitySelect({
    fetchFn: vesselTypeService.getAll,
    enabled: open,
  });

  const vesselTypeOptions = useMemo(
    () =>
      vesselTypes
        .filter((type) => type.id !== undefined)
        .map((type) => ({
          value: type.id as number,
          label: type.name,
          searchTerms: [String(type.id), type.description || ''].filter(Boolean),
        })),
    [vesselTypes],
  );

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={vesselRecord ? 'Edit Vessel Record' : 'Create Vessel Record'}
      description={
        vesselRecord
          ? 'Update vessel record details'
          : 'Enter details to register a new vessel record'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <div className="grid grid-cols-2 gap-4">
        {!vesselRecord && (
          <FormInputField
            control={form.control}
            name="imoNumber"
            label="IMO Number (6 digits)"
            type="text"
            required
            disabled={isSubmitting}
            className="col-span-1"
          />
        )}

        <FormInputField
          control={form.control}
          name="name"
          label="Name"
          required
          disabled={isSubmitting}
          className={!vesselRecord ? 'col-span-1' : 'col-span-2'}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormInputField
          control={form.control}
          name="vesselOwner"
          label="Vessel Owner"
          required
          disabled={isSubmitting}
        />

        <FormInputField
          control={form.control}
          name="vesselOperator"
          label="Vessel Operator"
          required
          disabled={isSubmitting}
        />
      </div>

      <FormFieldSet legend="Dimensions" className="bg-gray-50">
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
            name="beam"
            label="Beam (m)"
            type="number"
            step="0.01"
            required
            disabled={isSubmitting}
          />

          <FormInputField
            control={form.control}
            name="draft"
            label="Draft (m)"
            type="number"
            step="0.01"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      <FormComboboxField
        control={form.control}
        name="vesselTypeId"
        label="Vessel Type"
        required
        options={vesselTypeOptions}
        placeholder="Select a Vessel Type"
        searchPlaceholder="Search by Id, name or description..."
        isLoading={isLoadingTypes}
        loadingText="Loading types..."
        disabled={isSubmitting}
      />

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={vesselRecord ? 'Save Changes' : 'Create Vessel'}
      />
    </EntityDialog>
  );
}