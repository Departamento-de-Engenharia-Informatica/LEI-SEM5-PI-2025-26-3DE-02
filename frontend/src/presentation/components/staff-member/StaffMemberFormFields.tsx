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
import { useTranslation } from 'react-i18next';

interface StaffMemberFormFieldsProps {
  form: UseFormReturn<StaffMemberValidationData>;
  isSubmitting: boolean;
  isEditing?: boolean;
}

export function StaffMemberFormFields({ form, isSubmitting, isEditing }: StaffMemberFormFieldsProps) {
  const { t } = useTranslation();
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
      <FormFieldSet legend={t('staffMember.form.sections.generalInfo')}>
        <div className="grid grid-cols-2 gap-4">
          {!isEditing && (
            <FormInputField
              control={form.control}
              name="id"
              label={t('staffMember.form.fields.id')}
              type="text"
              required
              disabled={isSubmitting}
            />
          )}

          <FormInputField
            control={form.control}
            name="shortName"
            label={t('staffMember.form.fields.shortName')}
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormInputField
            control={form.control}
            name="email"
            label={t('staffMember.form.fields.email')}
            type="email"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="phone"
            label={t('staffMember.form.fields.phone')}
            type="tel"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      <FormFieldSet legend={t('staffMember.form.sections.workingTime')}>
        <FormField
          control={form.control}
          name="daysOfWeek"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('staffMember.form.fields.daysOfWeek')} *</FormLabel>
              <FormControl>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3, 4, 5, 6].map((dayValue) => (
                    <div key={dayValue} className="flex items-center space-x-2">
                      <Checkbox
                        id={`day-${dayValue}`}
                        checked={field.value?.includes(dayValue)}
                        onCheckedChange={(checked: any) => {
                          const current = field.value || [];
                          if (checked) {
                            field.onChange([...current, dayValue]);
                          } else {
                            field.onChange(current.filter((v: number) => v !== dayValue));
                          }
                        }}
                      />
                      <label htmlFor={`day-${dayValue}`} className="text-sm">
                        {t(`staffMember.form.daysShort.${dayValue}`)}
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
            label={t('staffMember.form.fields.startHour')}
            type="time"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="endHour"
            label={t('staffMember.form.fields.endHour')}
            type="time"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      <FormFieldSet legend={t('staffMember.form.sections.qualifications')}>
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
                    ? t('staffMember.form.loadingQualifications')
                    : availableQualifications.length === 0
                      ? t('staffMember.form.noQualificationsAvailable')
                      : t('staffMember.form.selectQualification')}
                  <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 shrink-0" />
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-full bg-white">
                <Command>
                  <CommandInput placeholder={t('staffMember.form.searchQualificationPlaceholder')} />
                  <CommandList>
                    <CommandEmpty>{t('staffMember.form.noQualificationFound')}</CommandEmpty>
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
                <span className="text-sm text-muted-foreground p-2">{t('staffMember.form.noQualificationsSelected')}</span>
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

