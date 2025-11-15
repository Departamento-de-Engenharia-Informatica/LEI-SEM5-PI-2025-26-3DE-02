import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet, FormSelectField, FormSwitchField } from '@/presentation/components/shared/FormFields';
import { StorageAreaValidationData } from '@/domain/storage-area/validation/storageAreaValidation';
import { useEffect, useState } from 'react';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { Dock } from '@/domain/dock/entities/Dock';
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
import { Input } from '@/presentation/components/ui/input';
import { Label } from '@/presentation/components/ui/label';
import { FormField } from '@/presentation/components/ui/form';

interface StorageAreaFormFieldsProps {
  form: UseFormReturn<StorageAreaValidationData>;
  isSubmitting: boolean;
}

export function StorageAreaFormFields({ form, isSubmitting }: StorageAreaFormFieldsProps) {
  return (
    <>
      <StorageAreaBasicFields form={form} isSubmitting={isSubmitting} />
      <StorageAreaCapacityFields form={form} isSubmitting={isSubmitting} />
      <StorageAreaDockAssociationFields form={form} isSubmitting={isSubmitting} />
    </>
  );
}

function StorageAreaBasicFields({ form, isSubmitting }: StorageAreaFormFieldsProps) {
  return (
    <FormFieldSet legend="Basic Information">
      <FormSelectField
        control={form.control}
        name="type"
        label="Storage Area Type"
        required
        disabled={isSubmitting}
        options={[
          { value: 'Yard', label: 'Yard' },
          { value: 'Warehouse', label: 'Warehouse' },
        ]}
      />

      <FormInputField
        control={form.control}
        name="location"
        label="Location"
        required
        disabled={isSubmitting}
        placeholder="Enter storage area location"
      />
    </FormFieldSet>
  );
}

function StorageAreaCapacityFields({ form, isSubmitting }: StorageAreaFormFieldsProps) {
  return (
    <FormFieldSet legend="Capacity">
      <div className="grid grid-cols-2 gap-4">
        <FormInputField
          control={form.control}
          name="maxCapacityTEU"
          label="Max Capacity (TEU)"
          type="number"
          step="1"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="currentOccupancyTEU"
          label="Current Occupancy (TEU)"
          type="number"
          step="1"
          required
          disabled={isSubmitting}
        />
      </div>
    </FormFieldSet>
  );
}

function StorageAreaDockAssociationFields({ form, isSubmitting }: StorageAreaFormFieldsProps) {
  const [allDocks, setAllDocks] = useState<Dock[]>([]);
  const [isLoadingDocks, setIsLoadingDocks] = useState(false);

  useEffect(() => {
    let mounted = true;
    setIsLoadingDocks(true);
    const getAllDocksUseCase = dockContainer.getAllDocksUseCase();
    getAllDocksUseCase
      .execute()
      .then((data) => {
        if (mounted) setAllDocks(data);
      })
      .catch(() => {
      })
      .finally(() => {
        if (mounted) setIsLoadingDocks(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const servesAllDocks = form.watch('servesAllDocks');
  const selectedDockIds: number[] = form.watch('associatedDocks') || [];
  const distanceToDock: Record<number, number> = form.watch('distanceToDock') || {};

  const availableDocks = allDocks.filter(
    (dock) => dock.id !== undefined && !selectedDockIds.includes(dock.id),
  );

  const addDockToForm = (id: number) => {
    const current = form.getValues('associatedDocks') || [];
    if (!current.includes(id)) {
      form.setValue('associatedDocks', [...current, id], { shouldValidate: true });
      // Initialize distance to 0
      const currentDistances = form.getValues('distanceToDock') || {};
      form.setValue('distanceToDock', { ...currentDistances, [id]: 0 }, { shouldValidate: true });
    }
  };

  const removeDockFromForm = (id: number) => {
    const current = form.getValues('associatedDocks') || [];
    form.setValue(
      'associatedDocks',
      current.filter((dockId: number) => dockId !== id),
      { shouldValidate: true },
    );
    // Remove distance entry
    const currentDistances = form.getValues('distanceToDock') || {};
    const newDistances = { ...currentDistances };
    delete newDistances[id];
    form.setValue('distanceToDock', newDistances, { shouldValidate: true });
  };

  const updateDistance = (dockId: number, distance: number) => {
    const currentDistances = form.getValues('distanceToDock') || {};
    form.setValue('distanceToDock', { ...currentDistances, [dockId]: distance }, { shouldValidate: true });
  };

  return (
    <FormFieldSet legend="Dock Association">
      <FormField
        control={form.control}
        name="associatedDocks"
        render={({ fieldState }) => (
          <div className="space-y-3">

            <FormSwitchField
              control={form.control}
              name="servesAllDocks"
              label="Serves All Docks"
              description="If enabled, this storage area can serve all docks in the port"
              disabled={isSubmitting}
            />

            {!servesAllDocks && (
              <>
                <div className="flex gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-between bg-white h-10"
                        disabled={isLoadingDocks || availableDocks.length === 0 || isSubmitting}
                      >
                        {isLoadingDocks
                          ? "Loading docks..."
                          : availableDocks.length === 0
                            ? "All docks selected"
                            : "Select associated docks"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>

                    <PopoverContent className="w-[400px] p-0 bg-white">
                      <Command>
                        <CommandInput placeholder="Search docks..." />
                        <CommandList>
                          <CommandEmpty>No docks found.</CommandEmpty>
                          <CommandGroup>
                            {availableDocks.map((dock) => (
                              <CommandItem
                                key={dock.id}
                                onSelect={() => dock.id && addDockToForm(dock.id)}
                              >
                                <Check className="mr-2 h-4 w-4 opacity-0" />
                                <span>{dock.name}</span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                {selectedDockIds.length > 0 && (
                  <div className="space-y-2">
                    <Label>Associated Docks & Distances</Label>

                    {selectedDockIds.map((id) => {
                      const dock = allDocks.find((d) => d.id === id);
                      return (
                        <div
                          key={id}
                          className="flex items-center gap-2 p-2 border rounded-md bg-gray-50"
                        >
                          <Badge variant="secondary">{dock?.name || `ID: ${id}`}</Badge>

                          <div className="flex-1 flex items-center gap-2">
                            <Label htmlFor={`distance-${id}`} className="text-xs whitespace-nowrap">
                              Distance (m):
                            </Label>
                            <Input
                              id={`distance-${id}`}
                              type="number"
                              step="0.01"
                              min="0"
                              value={distanceToDock[id] ?? 0}
                              onChange={(e) =>
                                updateDistance(id, parseFloat(e.target.value) || 0)
                              }
                              disabled={isSubmitting}
                              className="h-8 w-24"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => removeDockFromForm(id)}
                            disabled={isSubmitting}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ERROR MESSAGE HERE */}
                {fieldState.error && (
                  <p className="text-sm text-red-500">{fieldState.error.message}</p>
                )}
              </>
            )}
          </div>
        )}
      />
    </FormFieldSet>
  );
}
