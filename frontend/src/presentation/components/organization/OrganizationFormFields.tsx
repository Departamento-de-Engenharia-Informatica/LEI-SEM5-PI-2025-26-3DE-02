import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import { OrganizationValidationData } from '@/modules/organization';

interface OrganizationFormFieldsProps {
  form: UseFormReturn<OrganizationValidationData>;
  isSubmitting: boolean;
  isEditing: boolean;
}

export function OrganizationFormFields({ form, isSubmitting, isEditing }: OrganizationFormFieldsProps) {
  return (
    <>
      {!isEditing && (
        <FormInputField
          control={form.control}
          name="id"
          label="Organization ID"
          required
          disabled={isSubmitting}
        />
      )}

      <div className="grid grid-cols-2 gap-4">
        <FormInputField
          control={form.control}
          name="legalName"
          label="Legal Name"
          required
          disabled={isSubmitting}
        />

        <FormInputField
          control={form.control}
          name="alternativeName"
          label="Alternative Name"
          required
          disabled={isSubmitting}
        />
      </div>

      <FormInputField
        control={form.control}
        name="taxNumber"
        label="Tax Number"
        required
        disabled={isSubmitting}
      />

      <FormFieldSet legend="Address" className="bg-gray-50">
        <FormInputField
          control={form.control}
          name="street"
          label="Street"
          required
          disabled={isSubmitting}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormInputField
            control={form.control}
            name="city"
            label="City"
            required
            disabled={isSubmitting}
          />

          <FormInputField
            control={form.control}
            name="country"
            label="Country"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      {!isEditing && (
        <FormInputField
          control={form.control}
          name="representativeId"
          label="Representative ID (Optional)"
          type="number"
          disabled={isSubmitting}
        />
      )}
    </>
  );
}

