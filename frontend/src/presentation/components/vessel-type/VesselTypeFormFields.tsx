import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import { VesselTypeValidationData } from 'modules/vessel-type';

interface VesselTypeFormFieldsProps {
  form: UseFormReturn<VesselTypeValidationData>;
  isSubmitting: boolean;
}

export function VesselTypeFormFields({ form, isSubmitting }: VesselTypeFormFieldsProps) {
  return (
    <>
      <VesselTypeBasicFields form={form} isSubmitting={isSubmitting} />
      <VesselTypeDimensionsFields form={form} isSubmitting={isSubmitting} />
      <VesselTypeCargoConfigFields form={form} isSubmitting={isSubmitting} />
    </>
  );
}

function VesselTypeBasicFields({ form, isSubmitting }: VesselTypeFormFieldsProps) {
  return (
    <>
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
    </>
  );
}

function VesselTypeDimensionsFields({ form, isSubmitting }: VesselTypeFormFieldsProps) {
  return (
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
  );
}

function VesselTypeCargoConfigFields({ form, isSubmitting }: VesselTypeFormFieldsProps) {
  return (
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
  );
}

