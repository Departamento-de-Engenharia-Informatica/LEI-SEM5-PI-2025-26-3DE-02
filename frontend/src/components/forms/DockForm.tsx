import { Dock, dockService } from '@/services/dockService';
import { useEntityForm } from '@/hooks/useEntityForm';
import { dockSchema, dockDefaultValues } from '@/schemas/dockSchema';
import { EntityDialog } from '@/components/shared/EntityDialog';
import { FormInputField, FormFieldSet } from '@/components/shared/FormFields';
import { FormActions } from '@/components/shared/FormActions';
import { useEffect, useState } from 'react';
import { vesselTypeService, VesselType } from '@/services/vesselTypeService';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, ChevronsUpDown, X } from 'lucide-react';

interface DockFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dock?: Dock | null;
}

export function DockFormDialog({ open, onOpenChange, dock }: DockFormDialogProps) {
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: dockSchema,
    defaultValues: dockDefaultValues,
    entity: dock,
    service: dockService,
    queryKey: 'docks',
    entityName: 'Dock',
    onSuccess: () => onOpenChange(false),
    open,
  });

  const [allVesselTypes, setAllVesselTypes] = useState<VesselType[]>([]);
  const [isLoadingVesselTypes, setIsLoadingVesselTypes] = useState(false);

  useEffect(() => {
    let mounted = true;
    setIsLoadingVesselTypes(true);
    void vesselTypeService
      .getAll()
      .then((data) => {
        if (mounted) setAllVesselTypes(data);
      })
      .catch(() => {
        // silently ignore here; UI will show empty list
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
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={dock ? 'Edit Dock' : 'Create Dock'}
      description={dock ? 'Update dock details' : 'Enter details to register a new dock'}
      form={form}
      onSubmit={handleSubmit}
    >
      <FormInputField
        control={form.control}
        name="name"
        label="Name"
        required
        disabled={isSubmitting}
      />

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
                    ? 'No vessel types available'
                    : 'Select a Vessel Type'}
                  <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 shrink-0" />
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-full bg-white">
                <Command>
                  <CommandInput placeholder="Search by name..." />
                  <CommandList>
                    <CommandEmpty>No vessel type found.</CommandEmpty>
                    <CommandGroup>
                      {availableVesselTypes.map((vt) => (
                        <CommandItem
                          key={vt.id}
                          value={String(vt.id)}
                          onSelect={() => vt.id && addVesselTypeToForm(vt.id)}
                        >
                          <Check className="mr-2 h-4 w-4 opacity-0" />
                          {vt.name} (ID: {vt.id})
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
              {(!selectedVesselTypeIds || selectedVesselTypeIds.length === 0) ? (
                <span className="text-sm text-muted-foreground p-2">No vessel types selected</span>
              ) : (
                selectedVesselTypeIds.map((id) => {
                  const vt = allVesselTypes.find((x) => x.id === id);
                  return (
                    <Badge
                      key={id}
                      variant="secondary"
                      className="gap-1 text-sm px-3 py-1 font-semibold bg-blue-100 text-blue-900 hover:bg-blue-200 rounded-lg"
                    >
                      {vt?.name || `ID: ${id}`}
                      <button
                        type="button"
                        onClick={() => removeVesselTypeFromForm(id)}
                        className="ml-1 hover:text-destructive"
                        aria-label="Remove vessel type"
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
        submitText={dock ? 'Save Changes' : 'Create Dock'}
      />
    </EntityDialog>
  );
}
