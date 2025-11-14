import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import { FormComboboxField } from '@/presentation/components/shared/FormComboboxField';
import { VesselRecordValidationData } from '@/modules/vessel-record';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { vesselTypeContainer } from '@/modules/vessel-type';

interface VesselRecordFormFieldsProps {
  form: UseFormReturn<VesselRecordValidationData>;
  isSubmitting: boolean;
  isEditing: boolean;
}

export function VesselRecordFormFields({ form, isSubmitting, isEditing }: VesselRecordFormFieldsProps) {
  return (
    <>
      <VesselRecordBasicFields form={form} isSubmitting={isSubmitting} isEditing={isEditing} />
      <VesselRecordOwnershipFields form={form} isSubmitting={isSubmitting} />
      <VesselRecordDimensionsFields form={form} isSubmitting={isSubmitting} />
      <VesselRecordTypeField form={form} isSubmitting={isSubmitting} />
    </>
  );
}

function VesselRecordBasicFields({ form, isSubmitting, isEditing }: VesselRecordFormFieldsProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      {!isEditing && (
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
        className={!isEditing ? 'col-span-1' : 'col-span-2'}
      />
    </div>
  );
}

function VesselRecordOwnershipFields({ form, isSubmitting }: Omit<VesselRecordFormFieldsProps, 'isEditing'>) {
  return (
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
  );
}

function VesselRecordDimensionsFields({ form, isSubmitting }: Omit<VesselRecordFormFieldsProps, 'isEditing'>) {
  return (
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
  );
}

function VesselRecordTypeField({ form, isSubmitting }: Omit<VesselRecordFormFieldsProps, 'isEditing'>) {
  const { data: vesselTypes = [], isLoading: isLoadingTypes } = useQuery({
    queryKey: ['vesselTypes'],
    queryFn: () => vesselTypeContainer.getAllVesselTypesUseCase().execute(),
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
  );
}

