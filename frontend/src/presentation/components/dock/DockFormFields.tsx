import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet } from '@/presentation/components/shared/FormFields';
import { DockValidationData } from '@/domain/dock/validation/dockValidation';
import { useEffect, useState } from 'react';
import { vesselTypeContainer } from '@/infrastructure/vessel-type/di/vesselTypeContainer';
import { VesselType } from '@/domain/vessel-type/entities/VesselType';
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

interface DockFormFieldsProps {
  form: UseFormReturn<DockValidationData>;
  isSubmitting: boolean;
}

export function DockFormFields({ form, isSubmitting }: DockFormFieldsProps) {
  return (
    <>
      <DockBasicFields form={form} isSubmitting={isSubmitting} />
      <DockLocationFields form={form} isSubmitting={isSubmitting} />
      <DockSpecificationsFields form={form} isSubmitting={isSubmitting} />
      <DockVesselTypesFields form={form} isSubmitting={isSubmitting} />
    </>
  );
}

function DockBasicFields({ form, isSubmitting }: DockFormFieldsProps) {
  return (
    <FormInputField
      control={form.control}
      name="name"
      label="Name"
      required
      disabled={isSubmitting}
    />
  );
}

function DockLocationFields({ form, isSubmitting }: DockFormFieldsProps) {
  return (
    <FormFieldSet legend="Location" className="bg-gray-50">
      <div className="grid grid-cols-2 gap-4">
        <FormInputField
          control={form.control}
          name="terminal"
          label="Terminal"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="berth"
          label="Berth"
          required
          disabled={isSubmitting}
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <FormInputField
          control={form.control}
          name="x"
          label="X Coordinate"
          type="number"
          step="0"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="y"
          label="Y Coordinate"
          type="number"
          step="0"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="z"
          label="Z Coordinate"
          type="number"
          step="0"
          required
          disabled={isSubmitting}
        />
      </div>
    </FormFieldSet>
  );
}

function DockSpecificationsFields({ form, isSubmitting }: DockFormFieldsProps) {
  return (
    <FormFieldSet legend="Specifications">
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
          name="depth"
          label="Depth (m)"
          type="number"
          step="0.01"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="maxDraft"
          label="Max Draft (m)"
          type="number"
          step="0.01"
          required
          disabled={isSubmitting}
        />
      </div>

      <FormInputField
        control={form.control}
        name="numberOfSTSCranes"
        label="Number Of STS Cranes"
        type="number"
        step="1"
        required
        disabled={isSubmitting}
      />
    </FormFieldSet>
  );
}

function DockVesselTypesFields({ form, isSubmitting }: DockFormFieldsProps) {
  const [allVesselTypes, setAllVesselTypes] = useState<VesselType[]>([]);
  const [isLoadingVesselTypes, setIsLoadingVesselTypes] = useState(false);

  useEffect(() => {
    let mounted = true;
    setIsLoadingVesselTypes(true);
    const getAllVesselTypesUseCase = vesselTypeContainer.getAllVesselTypesUseCase();
    getAllVesselTypesUseCase
      .execute()
      .then((data) => {
        if (mounted) setAllVesselTypes(data);
      })
      .catch(() => {
      })
      .finally(() => {
        if (mounted) setIsLoadingVesselTypes(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const selectedVesselTypeIds: number[] = form.watch('allowedVesselTypeIds') || [];
  const availableVesselTypes = allVesselTypes.filter(
    (vt) => vt.id !== undefined && !selectedVesselTypeIds.includes(vt.id),
  );

  const addVesselTypeToForm = (id: number) => {
    const current = form.getValues('allowedVesselTypeIds') || [];
    if (!current.includes(id)) {
      form.setValue('allowedVesselTypeIds', [...current, id], { shouldValidate: true });
    }
  };

  const removeVesselTypeFromForm = (id: number) => {
    const current = form.getValues('allowedVesselTypeIds') || [];
    form.setValue(
      'allowedVesselTypeIds',
      current.filter((vtId: number) => vtId !== id),
      { shouldValidate: true },
    );
  };

  return (
    <FormFieldSet legend="Allowed Vessel Types">
      <div className="space-y-3">
        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-between bg-white h-10"
                disabled={isLoadingVesselTypes || availableVesselTypes.length === 0}
              >
                {isLoadingVesselTypes
                  ? 'Loading vessel types...'
                  : availableVesselTypes.length === 0
                  ? 'All vessel types selected'
                  : 'Select vessel types'}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0 bg-white">
              <Command>
                <CommandInput placeholder="Search vessel types..." />
                <CommandList>
                  <CommandEmpty>No vessel types found.</CommandEmpty>
                  <CommandGroup>
                    {availableVesselTypes.map((vt) => (
                      <CommandItem
                        key={vt.id}
                        onSelect={() => {
                          if (vt.id !== undefined) {
                            addVesselTypeToForm(vt.id);
                          }
                        }}
                      >
                        <Check className="mr-2 h-4 w-4 opacity-0" />
                        <span>{vt.name}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex flex-wrap gap-2">
          {selectedVesselTypeIds.map((id) => {
            const vt = allVesselTypes.find((v) => v.id === id);
            return (
              <Badge key={id} variant="secondary" className="text-sm">
                {vt?.name || `ID: ${id}`}
                <button
                  type="button"
                  onClick={() => removeVesselTypeFromForm(id)}
                  className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  disabled={isSubmitting}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            );
          })}
        </div>
      </div>
    </FormFieldSet>
  );
}