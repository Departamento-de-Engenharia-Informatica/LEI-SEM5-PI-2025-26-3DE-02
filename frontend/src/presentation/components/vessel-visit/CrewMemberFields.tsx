import { UseFormReturn, useFieldArray } from 'react-hook-form';
import { Button } from '@/presentation/components/ui/button';
import { Label } from '@/presentation/components/ui/label';
import { Plus, Trash2 } from 'lucide-react';
import { VesselVisitValidationData } from '@/domain/vessel-visit/validation/vesselVisitValidation';
import { FormInputField } from '@/presentation/components/shared/FormFields';
import { useTranslation } from 'react-i18next';

interface CrewMemberFieldsProps {
  form: UseFormReturn<VesselVisitValidationData>;
  isSubmitting: boolean;
}

export function CrewMemberFields({ form, isSubmitting }: CrewMemberFieldsProps) {
  const { t } = useTranslation();
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'crewMembers',
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>{t('vesselVisit.crew.title')}</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ name: '', citizenID: '', nationality: '' })}
          disabled={isSubmitting}
        >
          <Plus className="mr-2 h-4 w-4" />
          {t('vesselVisit.crew.addMember')}
        </Button>
      </div>

      {fields.map((field, index) => (
        <div key={field.id} className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">{t('vesselVisit.crew.memberLabel', { number: index + 1 })}</h4>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => remove(index)}
              disabled={isSubmitting}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <FormInputField
              control={form.control}
              name={`crewMembers.${index}.name`}
              label={t('vesselVisit.crew.fields.name')}
              placeholder={t('vesselVisit.crew.fields.namePlaceholder')}
              disabled={isSubmitting}
              required
            />

            <FormInputField
              control={form.control}
              name={`crewMembers.${index}.citizenID`}
              label={t('vesselVisit.crew.fields.citizenID')}
              placeholder={t('vesselVisit.crew.fields.citizenIDPlaceholder')}
              disabled={isSubmitting}
              required
            />

            <FormInputField
              control={form.control}
              name={`crewMembers.${index}.nationality`}
              label={t('vesselVisit.crew.fields.nationality')}
              placeholder={t('vesselVisit.crew.fields.nationalityPlaceholder')}
              disabled={isSubmitting}
              required
            />
          </div>
        </div>
      ))}

      {fields.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {t('vesselVisit.crew.noMembers')}
        </p>
      )}
    </div>
  );
}