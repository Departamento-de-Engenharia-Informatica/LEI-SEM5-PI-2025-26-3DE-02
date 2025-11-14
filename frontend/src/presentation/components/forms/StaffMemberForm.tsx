import { StaffMember, staffMemberService } from '@/services/staffMemberService';
import { useEntityForm } from '@/presentation/hooks/useEntityForm';
import { staffMemberDefaultValues, staffMemberSchema } from '@/schemas/staffMemberSchema';
import { EntityDialog } from '@/presentation/components/shared/EntityDialog';
import { FormFieldSet, FormInputField } from '@/presentation/components/shared/FormFields';
import { FormActions } from '@/presentation/components/shared/FormActions';
import { useEffect, useState } from 'react';
import { Qualification, qualificationService } from '@/services/qualificationService';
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
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/presentation/components/ui/form';

interface StaffMemberFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffMember?: StaffMember | null;
}

export function StaffMemberFormDialog({
  open,
  onOpenChange,
  staffMember,
}: StaffMemberFormDialogProps) {
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: staffMemberSchema,
    defaultValues: staffMemberDefaultValues,
    entity: staffMember,
    service: staffMemberService,
    queryKey: 'staffMembers',
    entityName: 'Staff Member',
    onSuccess: () => onOpenChange(false),
    open,
  });

  const [allQualifications, setAllQualifications] = useState<Qualification[]>([]);
  const [isLoadingQualifications, setIsLoadingQualifications] = useState(false);

  useEffect(() => {
    let mounted = true;
    setIsLoadingQualifications(true);
    void qualificationService
      .getAll()
      .then((data) => {
        if (mounted) setAllQualifications(data);
      })
      .catch(() => {
      })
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
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={staffMember ? 'Edit Staff Member' : 'Create Staff Member'}
      description={
        staffMember ? 'Update staff member details' : 'Enter details to register a new staff member'
      }
      form={form}
      onSubmit={handleSubmit}
    >
      <FormFieldSet legend="General Info">
        <div className="grid grid-cols-2 gap-4">
          {!staffMember && (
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
                  {[
                    { label: 'Sunday', value: 0 },
                    { label: 'Monday', value: 1 },
                    { label: 'Tuesday', value: 2 },
                    { label: 'Wednesday', value: 3 },
                    { label: 'Thursday', value: 4 },
                    { label: 'Friday', value: 5 },
                    { label: 'Saturday', value: 6 },
                  ].map((d) => {
                    const checked = Array.isArray(field.value) && field.value.includes(d.value);
                    return (
                      <label key={d.value} className="inline-flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          value={d.value}
                          checked={checked}
                          disabled={isSubmitting}
                          onChange={(e) => {
                            const val = Number((e.target as HTMLInputElement).value);
                            const current = Array.isArray(field.value) ? [...field.value] : [];
                            if ((e.target as HTMLInputElement).checked) {
                              if (!current.includes(val)) current.push(val);
                            } else {
                              const idx = current.indexOf(val);
                              if (idx >= 0) current.splice(idx, 1);
                            }
                            current.sort((a, b) => a - b);
                            field.onChange(current);
                          }}
                          className="h-4 w-4"
                        />
                        <span>{d.label}</span>
                      </label>
                    );
                  })}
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
            label="Start Hour (HH:MM)"
            type="time"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="endHour"
            label="End Hour (HH:MM)"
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

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={staffMember ? 'Save Changes' : 'Create Staff Member'}
      />
    </EntityDialog>
  );
}