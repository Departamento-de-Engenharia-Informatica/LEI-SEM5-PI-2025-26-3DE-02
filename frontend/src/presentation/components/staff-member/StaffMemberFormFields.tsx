import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import { StaffMemberValidationData } from '@/modules/staff-member';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/presentation/components/ui/form';
import { Checkbox } from '@/presentation/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/presentation/components/ui/popover';
import { Button } from '@/presentation/components/ui/button';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/presentation/components/ui/command';
import { Badge } from '@/presentation/components/ui/badge';
import { useEffect, useState } from 'react';
import { Qualification, qualificationContainer } from '@/modules/qualification';

interface StaffMemberFormFieldsProps {
  form: UseFormReturn<StaffMemberValidationData>;
  isSubmitting: boolean;
  isEditing?: boolean;
}

const daysOfWeek = [
  { label: 'Sunday', value: 0 },
  { label: 'Monday', value: 1 },
  { label: 'Tuesday', value: 2 },
  { label: 'Wednesday', value: 3 },
  { label: 'Thursday', value: 4 },
  { label: 'Friday', value: 5 },
  { label: 'Saturday', value: 6 },
];

export function StaffMemberFormFields({ form, isSubmitting, isEditing }: StaffMemberFormFieldsProps) {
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

  const selectedQualifications: string[] = form.watch('qualifications') || [];
  const availableQualifications = allQualifications.filter(
    (q) => !selectedQualifications.includes(q.code),
  );

  const addQualificationToForm = (code: string) => {
    const current = form.getValues('qualifications') || [];
    if (!current.includes(code)) {
      form.setValue('qualifications', [...current, code], { shouldValidate: true });
    }
  };

  const removeQualificationFromForm = (code: string) => {
    const current = form.getValues('qualifications') || [];
    form.setValue(
      'qualifications',
      current.filter((c: string) => c !== code),
      { shouldValidate: true },
    );
  };

  return (
    <>
      <FormFieldSet legend="General Info">
        <div className="grid grid-cols-2 gap-4">
          {!isEditing && (
            <FormInputField
              control={form.control}
              name="id"
              label="Mecanographic Number (ID)"
              type="text"
              required
              disabled={isSubmitting}
            />
          )}

          <FormInputField
            control={form.control}
            name="shortName"
            label="Short Name"
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormInputField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="phone"
            label="Phone Number"
            type="tel"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      <FormFieldSet legend="Working Time">
        <FormField
          control={form.control}
          name="daysOfWeek"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Days of Week *</FormLabel>
              <FormControl>
                <div className="grid grid-cols-4 gap-2">
                  {daysOfWeek.map((day) => (
                    <div key={day.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`day-${day.value}`}
                        checked={field.value?.includes(day.value)}
                        onCheckedChange={(checked: any) => {
                          const current = field.value || [];
                          if (checked) {
                            field.onChange([...current, day.value]);
                          } else {
                            field.onChange(current.filter((v: number) => v !== day.value));
                          }
                        }}
                      />
                      <label htmlFor={`day-${day.value}`} className="text-sm">
                        {day.label}
                      </label>
                    </div>
                  ))}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormInputField
            control={form.control}
            name="startHour"
            label="Start Hour"
            type="time"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="endHour"
            label="End Hour"
            type="time"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      <FormFieldSet legend="Qualifications">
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
                          <Check className={q.code ? 'mr-2 h-4 w-4 opacity-0' : 'mr-2 h-4 w-4 opacity-0'} />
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
              {(!selectedQualifications || selectedQualifications.length === 0) ? (
                <span className="text-sm text-muted-foreground p-2">No qualifications selected</span>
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

