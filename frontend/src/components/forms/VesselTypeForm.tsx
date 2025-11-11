import { vesselTypeSchema, vesselTypeDefaultValues } from '@/schemas/vesselTypeSchema';
import { useEntityForm } from '@/hooks/useEntityForm';
import { vesselTypeService, VesselType } from '@/services/vesselTypeService';
import { EntityDialog } from '@/components/shared/EntityDialog';
import { FormInputField, FormFieldSet } from '@/components/shared/FormFields';
import { FormActions } from '@/components/shared/FormActions';

interface VesselTypeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vesselType?: VesselType | null;
}

export function VesselTypeFormDialog({
  open,
  onOpenChange,
  vesselType,
}: VesselTypeFormDialogProps) {
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: vesselTypeSchema,
    defaultValues: vesselTypeDefaultValues,
    entity: vesselType,
    service: vesselTypeService,
    queryKey: 'vesselTypes',
    entityName: 'Vessel Type',
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={vesselType ? 'Edit Vessel Type' : 'Create Vessel Type'}
      description={
        vesselType ? 'Update vessel type details' : 'Enter details to register a new vessel type'
      }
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

      <FormInputField
        control={form.control}
        name="description"
        label="Description"
        required
        rows={2}
        disabled={isSubmitting}
      />

      <FormFieldSet legend="Dimensions" className="bg-gray-50">
        <div className="grid grid-cols-3 gap-4">
          <FormInputField
            control={form.control}
            name="length"
            label="Length (m)"
            type="number"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="beam"
            label="Beam (m)"
            type="number"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="draft"
            label="Draft (m)"
            type="number"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      <FormFieldSet legend="Cargo Configuration" className="bg-gray-50">
        <div className="grid grid-cols-4 gap-4">
          <FormInputField
            control={form.control}
            name="maxNumberOfRows"
            label="Number of Rows"
            type="number"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="maxNumberOfBays"
            label="Number of Bays"
            type="number"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="maxNumberOfTiers"
            label="Number of Tiers"
            type="number"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="capacity"
            label="Capacity (TEU)"
            type="number"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={vesselType ? 'Save Changes' : 'Create Type'}
      />
    </EntityDialog>
  );
}