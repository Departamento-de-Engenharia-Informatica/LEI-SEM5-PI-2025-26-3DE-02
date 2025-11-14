import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import { ResourceValidationData, ResourceKind } from '@/modules/resource';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/presentation/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/presentation/components/ui/select';
import { useEffect, useState } from 'react';
import { Qualification, qualificationContainer } from '@/modules/qualification';
import { Popover, PopoverContent, PopoverTrigger } from '@/presentation/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/presentation/components/ui/command';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Check, ChevronsUpDown, X } from 'lucide-react';

interface ResourceFormFieldsProps {
  form: UseFormReturn<ResourceValidationData>;
  isSubmitting: boolean;
  isEditing: boolean;
}


export function ResourceFormFields({ form, isSubmitting, isEditing }: ResourceFormFieldsProps) {
  const [allQualifications, setAllQualifications] = useState<Qualification[]>([]);
  const [isLoadingQualifications, setIsLoadingQualifications] = useState(false);

  useEffect(() => {
    let mounted = true;
    setIsLoadingQualifications(true);
    const getAllQualificationsUseCase = qualificationContainer.getAllQualificationsUseCase();

    getAllQualificationsUseCase
      .execute()
      .then((data) => {
        if (mounted) setAllQualifications(data);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoadingQualifications(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const selectedQualifications: string[] = form.watch('requiredQualificationCodes') || [];
  const availableQualifications = allQualifications.filter(
    (q) => !selectedQualifications.includes(q.code),
  );

  const addQualificationToForm = (code: string) => {
    const current = form.getValues('requiredQualificationCodes') || [];
    if (!current.includes(code)) {
      form.setValue('requiredQualificationCodes', [...current, code], { shouldValidate: true });
    }
  };

  const removeQualificationFromForm = (code: string) => {
    const current = form.getValues('requiredQualificationCodes') || [];
    form.setValue(
      'requiredQualificationCodes',
      current.filter((c: string) => c !== code),
      { shouldValidate: true },
    );
  };

  const kind = form.watch('kind');

  const renderCapacityFields = () => {
    switch (kind) {
      case 'Truck':
        return (
          <FormFieldSet legend="Operational Capacity">
            <div className="grid grid-cols-2 gap-4">
              <FormInputField
                control={form.control}
                name="containersPerTrip"
                label="Containers Per Trip"
                type="number"
                disabled={isSubmitting}
              />
              <FormInputField
                control={form.control}
                name="averageSpeedKmPerHour"
                label="Average Speed (km/h)"
                type="number"
                disabled={isSubmitting}
              />
            </div>
          </FormFieldSet>
        );
      case 'Crane_Fixed':
      case 'Crane_Mobile':
        return (
          <FormFieldSet legend="Operational Capacity">
            <FormInputField
              control={form.control}
              name="containersPerHour"
              label="Containers Per Hour"
              type="number"
              disabled={isSubmitting}
            />
          </FormFieldSet>
        );
      case 'Other':
        return (
          <FormFieldSet legend="Operational Capacity">
            <FormInputField
              control={form.control}
              name="capacityDescription"
              label="Capacity Description"
              disabled={isSubmitting}
            />
          </FormFieldSet>
        );
    }
  };

  return (
    <>
      <FormFieldSet legend="General Info">
        <div className="grid grid-cols-2 gap-4">
          {!isEditing && (
            <FormInputField
              control={form.control}
              name="code"
              label="Code"
              required
              disabled={isSubmitting}
            />
          )}

          <FormInputField
            control={form.control}
            name="description"
            label="Description"
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormInputField
            control={form.control}
            name="assignedArea"
            label="Assigned Area"
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="setupTimeMinutes"
            label="Setup Time (minutes)"
            type="number"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      <FormFieldSet legend="Resource Type">
        <FormField
          control={form.control}
          name="kind"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Kind *</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value}
                disabled={isSubmitting || isEditing}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a resource kind" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="bg-white">
                  <SelectItem value="Crane_Fixed">Crane Fixed</SelectItem>
                  <SelectItem value="Crane_Mobile">Crane Mobile</SelectItem>
                  <SelectItem value="Truck">Truck</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {renderCapacityFields()}
      </FormFieldSet>

      <FormFieldSet legend="Required Qualifications">
        <div className="space-y-3">
          <div className="flex gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-between bg-white h-10"
                  disabled={isLoadingQualifications || availableQualifications.length === 0}
                >
                  {isLoadingQualifications
                    ? 'Loading qualifications...'
                    : availableQualifications.length === 0
                    ? 'No qualifications available'
                    : 'Select a Qualification'}
                  <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 shrink-0" />
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-full bg-white">
                <Command>
                  <CommandInput placeholder="Search by code or name..." />
                  <CommandList>
                    <CommandEmpty>No qualification found.</CommandEmpty>
                    <CommandGroup>
                      {availableQualifications.map((q) => (
                        <CommandItem
                          key={q.code}
                          value={q.code}
                          onSelect={(val) => addQualificationToForm(String(val))}
                        >
                          <Check className="mr-2 h-4 w-4 opacity-0" />
                          {q.name} ({q.code})
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border rounded-md">
              {!selectedQualifications || selectedQualifications.length === 0 ? (
                <span className="text-sm text-muted-foreground p-2">
                  No qualifications selected
                </span>
              ) : (
                selectedQualifications.map((code) => {
                  const q = allQualifications.find((x) => x.code === code);
                  return (
                    <Badge
                      key={code}
                      variant="secondary"
                      className="gap-1 text-sm px-3 py-1 font-semibold bg-blue-100 text-blue-900 hover:bg-blue-200 rounded-lg"
                    >
                      {q?.name || code}
                      <button
                        type="button"
                        onClick={() => removeQualificationFromForm(code)}
                        className="ml-1 hover:text-destructive"
                        aria-label="Remove qualification"
                        disabled={isSubmitting}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </FormFieldSet>
    </>
  );
}
