import { UseFormReturn, useFieldArray } from 'react-hook-form';
import { Button } from '@/presentation/components/ui/button';
import { Label } from '@/presentation/components/ui/label';
import { Plus, Trash2 } from 'lucide-react';
import { VesselVisitValidationData } from '@/domain/vessel-visit/validation/vesselVisitValidation';
import { FormInputField } from '@/presentation/components/shared/FormFields';

interface CrewMemberFieldsProps {
  form: UseFormReturn<VesselVisitValidationData>;
  isSubmitting: boolean;
}

export function CrewMemberFields({ form, isSubmitting }: CrewMemberFieldsProps) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'crewMembers',
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>Crew Members</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ name: '', citizenID: '', nationality: '' })}
          disabled={isSubmitting}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Crew Member
        </Button>
      </div>

      {fields.map((field, index) => (
        <div key={field.id} className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Crew Member {index + 1}</h4>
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
              label="Name"
              placeholder="John Doe"
              disabled={isSubmitting}
              required
            />

            <FormInputField
              control={form.control}
              name={`crewMembers.${index}.citizenID`}
              label="Citizen ID"
              placeholder="123456789"
              disabled={isSubmitting}
              required
            />

            <FormInputField
              control={form.control}
              name={`crewMembers.${index}.nationality`}
              label="Nationality"
              placeholder="USA"
              disabled={isSubmitting}
              required
            />
          </div>
        </div>
      ))}

      {fields.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No crew members added. Click "Add Crew Member" to add one.
        </p>
      )}
    </div>
  );
}