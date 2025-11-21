import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import { VesselTypeValidationData } from 'modules/vessel-type';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
  return (
    <>
      <FormInputField
        control={form.control}
        name="name"
        label={t('vesselType.fields.name')}
        required
        disabled={isSubmitting}
      />

      <FormInputField
        control={form.control}
        name="description"
        label={t('vesselType.fields.description')}
        required
        rows={2}
        disabled={isSubmitting}
      />
    </>
  );
}

function VesselTypeDimensionsFields({ form, isSubmitting }: VesselTypeFormFieldsProps) {
  const { t } = useTranslation();
  return (
    <FormFieldSet legend={t('vesselType.legends.dimensions')} className="bg-gray-50">
      <div className="grid grid-cols-3 gap-4">
        <FormInputField
          control={form.control}
          name="length"
          label={t('vesselType.fields.length')}
          type="number"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="beam"
          label={t('vesselType.fields.beam')}
          type="number"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="draft"
          label={t('vesselType.fields.draft')}
          type="number"
          required
          disabled={isSubmitting}
        />
      </div>
    </FormFieldSet>
  );
}

function VesselTypeCargoConfigFields({ form, isSubmitting }: VesselTypeFormFieldsProps) {
  const { t } = useTranslation();
  return (
    <FormFieldSet legend={t('vesselType.legends.cargoConfiguration')} className="bg-gray-50">
      <div className="grid grid-cols-4 gap-4">
        <FormInputField
          control={form.control}
          name="maxNumberOfRows"
          label={t('vesselType.fields.rows')}
          type="number"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="maxNumberOfBays"
          label={t('vesselType.fields.bays')}
          type="number"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="maxNumberOfTiers"
          label={t('vesselType.fields.tiers')}
          type="number"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="capacity"
          label={t('vesselType.fields.capacity')}
          type="number"
          required
          disabled={isSubmitting}
        />
      </div>
    </FormFieldSet>
  );
}
