import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import { FormComboboxField } from '@/presentation/components/shared/FormComboboxField';
import { VesselRecordValidationData } from '@/modules/vessel-record';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { vesselTypeContainer } from '@/modules/vessel-type';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-2 gap-4">
      {!isEditing && (
        <FormInputField
          control={form.control}
          name="imoNumber"
          label={t('vesselRecord.fields.imo')}
          type="text"
          required
          disabled={isSubmitting}
          className="col-span-1"
        />
      )}

      <FormInputField
        control={form.control}
        name="name"
        label={t('vesselRecord.fields.name')}
        required
        disabled={isSubmitting}
        className={!isEditing ? 'col-span-1' : 'col-span-2'}
      />
    </div>
  );
}

function VesselRecordOwnershipFields({ form, isSubmitting }: Omit<VesselRecordFormFieldsProps, 'isEditing'>) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-2 gap-4">
      <FormInputField
        control={form.control}
        name="vesselOwner"
        label={t('vesselRecord.fields.owner')}
        required
        disabled={isSubmitting}
      />

      <FormInputField
        control={form.control}
        name="vesselOperator"
        label={t('vesselRecord.fields.operator')}
        required
        disabled={isSubmitting}
      />
    </div>
  );
}

function VesselRecordDimensionsFields({ form, isSubmitting }: Omit<VesselRecordFormFieldsProps, 'isEditing'>) {
  const { t } = useTranslation();
  return (
    <FormFieldSet legend={t('vesselRecord.legends.dimensions') || 'Dimensions'} className="bg-gray-50">
      <div className="grid grid-cols-3 gap-4">
        <FormInputField
          control={form.control}
          name="length"
          label={t('vesselRecord.fields.length')}
          type="number"
          step="0.01"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="beam"
          label={t('vesselRecord.fields.beam')}
          type="number"
          step="0.01"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="draft"
          label={t('vesselRecord.fields.draft')}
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
  const { t } = useTranslation();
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
      label={t('vesselRecord.fields.type')}
      required
      options={vesselTypeOptions}
      placeholder={t('vesselRecord.selectTypePlaceholder')}
      searchPlaceholder={t('vesselRecord.searchTypePlaceholder')}
      isLoading={isLoadingTypes}
      loadingText={t('vesselRecord.loadingTypes')}
      disabled={isSubmitting}
    />
  );
}
