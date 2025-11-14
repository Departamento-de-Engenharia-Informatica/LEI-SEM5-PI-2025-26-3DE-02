import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import { OrganizationValidationData } from '@/modules/organization';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { FormComboboxField } from '@/presentation/components/shared/FormComboboxField';
import { representativeContainer } from '@/infrastructure/representative/di/representativeContainer';

interface OrganizationFormFieldsProps {
  form: UseFormReturn<OrganizationValidationData>;
  isSubmitting: boolean;
  isEditing: boolean;
}

export function OrganizationFormFields({
  form,
  isSubmitting,
  isEditing,
}: OrganizationFormFieldsProps) {
  return (
    <>
      <OrganizationBasicFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />
      <OrganizationRepresentativeField form={form} isSubmitting={isSubmitting} isEditing={isEditing} />
    </>
  );
}

function OrganizationBasicFields({ form, isSubmitting, isEditing }: OrganizationFormFieldsProps) {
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
    </>
  );
}

function OrganizationRepresentativeField({
  form,
  isSubmitting,
  isEditing,
}: OrganizationFormFieldsProps) {
  const { data: representatives = [], isLoading: isLoadingRepresentatives } = useQuery({
    queryKey: ['representatives'],
    queryFn: () => representativeContainer.getAllRepresentativesUseCase().execute(),
  });

  const representativesOptions = useMemo(
    () =>
      representatives
        .filter((rep) => rep.citizenId !== undefined)
        .map((rep) => ({
          value: rep.citizenId as number,
          label: rep.name,
          searchTerms: [String(rep.citizenId), rep.name, rep.email || ''].filter(Boolean),
        })),
    [representatives],
  );

  return (
    <>
      {!isEditing && (
        <FormComboboxField
          control={form.control}
          name="representativeId"
          label="Representative"
          required
          options={representativesOptions}
          placeholder="Select a Representative"
          searchPlaceholder="Search by name, email or citizen ID..."
          isLoading={isLoadingRepresentatives}
          loadingText="Loading representatives..."
          disabled={isSubmitting}
        />
      )}
    </>
  );
}