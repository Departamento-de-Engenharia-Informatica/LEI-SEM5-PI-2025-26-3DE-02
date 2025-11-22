import { UseFormReturn, useFieldArray } from 'react-hook-form';
import { Button } from '@/presentation/components/ui/button';
import { Label } from '@/presentation/components/ui/label';
import { Plus, Trash2 } from 'lucide-react';
import { VesselVisitValidationData } from '@/domain/vessel-visit/validation/vesselVisitValidation';
import { FormInputField, FormSelectField } from '@/presentation/components/shared/FormFields';
import { useTranslation } from 'react-i18next';

interface CargoManifestFieldsProps {
  form: UseFormReturn<VesselVisitValidationData>;
  isSubmitting: boolean;
}

export function CargoManifestFields({ form, isSubmitting }: CargoManifestFieldsProps) {
  const { t } = useTranslation();
  const {
    fields: manifestFields,
    append: appendManifest,
    remove: removeManifest,
  } = useFieldArray({
    control: form.control,
    name: 'cargoManifests',
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>{t('vesselVisit.manifest.title')}</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => appendManifest({ manifestType: 'Loading' as any, containers: [] })}
          disabled={isSubmitting || manifestFields.length >= 2}
        >
          <Plus className="mr-2 h-4 w-4" />
          {t('vesselVisit.manifest.addManifest')}
        </Button>
      </div>

      {manifestFields.map((manifestField, manifestIndex) => (
        <ManifestSection
          key={manifestField.id}
          form={form}
          manifestIndex={manifestIndex}
          onRemove={() => removeManifest(manifestIndex)}
          isSubmitting={isSubmitting}
        />
      ))}

      {manifestFields.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {t('vesselVisit.manifest.noManifests')}
        </p>
      )}
    </div>
  );
}

function ManifestSection({
  form,
  manifestIndex,
  onRemove,
  isSubmitting,
}: {
  form: UseFormReturn<VesselVisitValidationData>;
  manifestIndex: number;
  onRemove: () => void;
  isSubmitting: boolean;
}) {
  const { t } = useTranslation();
  const {
    fields: containerFields,
    append: appendContainer,
    remove: removeContainer,
  } = useFieldArray({
    control: form.control,
    name: `cargoManifests.${manifestIndex}.containers` as any,
  });

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">{t('vesselVisit.manifest.manifestLabel', { number: manifestIndex + 1 })}</h4>
        <Button type="button" variant="ghost" size="sm" onClick={onRemove} disabled={isSubmitting}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-2">
        <FormSelectField
          control={form.control}
          name={`cargoManifests.${manifestIndex}.manifestType` as any}
          label={t('vesselVisit.manifest.fields.type')}
          placeholder={t('vesselVisit.manifest.fields.typePlaceholder')}
          disabled={isSubmitting}
          required
          options={[
            { value: 'Loading', label: t('vesselVisit.manifest.types.loading') },
            { value: 'Unloading', label: t('vesselVisit.manifest.types.unloading') },
          ]}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>{t('vesselVisit.manifest.containers')}</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              appendContainer({
                containerID: '',
                cargoDescription: '',
                cargoType: 'General',
                bay: 1,
                row: 1,
                tier: 1,
              })
            }
            disabled={isSubmitting}
          >
            <Plus className="mr-2 h-4 w-4" />
            {t('vesselVisit.manifest.addContainer')}
          </Button>
        </div>

        {containerFields.map((containerField, containerIndex) => (
          <div key={containerField.id} className="space-y-3 rounded-lg border bg-muted/50 p-3">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-medium">{t('vesselVisit.manifest.containerLabel', { number: containerIndex + 1 })}</h5>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeContainer(containerIndex)}
                disabled={isSubmitting}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormInputField
                control={form.control}
                name={
                  `cargoManifests.${manifestIndex}.containers.${containerIndex}.containerID` as any
                }
                label={t('vesselVisit.manifest.fields.containerID')}
                placeholder={t('vesselVisit.manifest.fields.containerIDPlaceholder')}
                disabled={isSubmitting}
                required
              />

              <FormSelectField
                control={form.control}
                name={
                  `cargoManifests.${manifestIndex}.containers.${containerIndex}.cargoType` as any
                }
                label={t('vesselVisit.manifest.fields.cargoType')}
                placeholder={t('vesselVisit.manifest.fields.cargoTypePlaceholder')}
                disabled={isSubmitting}
                required
                options={[
                  { value: 'General', label: t('vesselVisit.manifest.cargoTypes.general') },
                  { value: 'Reefer', label: t('vesselVisit.manifest.cargoTypes.reefer') },
                  { value: 'Hazmat', label: t('vesselVisit.manifest.cargoTypes.hazmat') },
                  { value: 'Oversized', label: t('vesselVisit.manifest.cargoTypes.oversized') },
                  { value: 'Electronics', label: t('vesselVisit.manifest.cargoTypes.electronics') },
                  { value: 'Other', label: t('vesselVisit.manifest.cargoTypes.other') },
                ]}
              />
            </div>

            <FormInputField
              control={form.control}
              name={
                `cargoManifests.${manifestIndex}.containers.${containerIndex}.cargoDescription` as any
              }
              label={t('vesselVisit.manifest.fields.cargoDescription')}
              placeholder={t('vesselVisit.manifest.fields.cargoDescriptionPlaceholder')}
              disabled={isSubmitting}
              required
              className="sm:col-span-2"
            />

            <div className="grid grid-cols-3 gap-4">
              <FormInputField
                control={form.control}
                name={`cargoManifests.${manifestIndex}.containers.${containerIndex}.bay` as any}
                label={t('vesselVisit.manifest.fields.bay')}
                type="number"
                placeholder="1"
                disabled={isSubmitting}
                required
              />

              <FormInputField
                control={form.control}
                name={`cargoManifests.${manifestIndex}.containers.${containerIndex}.row` as any}
                label={t('vesselVisit.manifest.fields.row')}
                type="number"
                placeholder="1"
                disabled={isSubmitting}
                required
              />

              <FormInputField
                control={form.control}
                name={`cargoManifests.${manifestIndex}.containers.${containerIndex}.tier` as any}
                label={t('vesselVisit.manifest.fields.tier')}
                type="number"
                placeholder="1"
                disabled={isSubmitting}
                required
              />
            </div>
          </div>
        ))}

        {containerFields.length === 0 && (
          <p className="text-xs text-muted-foreground">
            {t('vesselVisit.manifest.noContainers')}
          </p>
        )}
      </div>
    </div>
  );
}
