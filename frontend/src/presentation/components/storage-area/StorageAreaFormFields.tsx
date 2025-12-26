import { UseFormReturn } from 'react-hook-form';
import { FormInputField, FormFieldSet, FormSelectField, FormSwitchField } from '@/presentation/components/shared/FormFields';
import { StorageAreaValidationData } from '@/domain/storage-area/validation/storageAreaValidation';
import { useEffect, useState } from 'react';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { Dock } from '@/domain/dock/entities/Dock';
import { Popover, PopoverContent, PopoverTrigger } from '@/presentation/components/ui/popover';
import { useTranslation } from 'react-i18next';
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
import { Placement3DModal } from '@/presentation/components/3d/editor/Placement3DModal';
import { Placement } from '@/presentation/components/3d/editor/PlacementEditor';
import { Box } from 'lucide-react';
import { storageAreaContainer } from '@/infrastructure/storage-area/di/storageAreaContainer';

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
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [existingAreas, setExistingAreas] = useState<Placement[]>([]);

  useEffect(() => {
    if (isModalOpen) {
      // Fetch existing storage areas and docks to show as obstacles
      const fetchObstacles = async () => {
        try {
          const [docksData, areasData] = await Promise.all([
            dockContainer.getAllDocksUseCase().execute(),
            storageAreaContainer.getAllStorageAreasUseCase().execute()
          ]);

          const currentId = (form.getValues() as any).id?.toString();

          const dockPlacements: Placement[] = docksData.map(dock => ({
            id: dock.id ? dock.id.toString() : `dock-${Math.random()}`,
            type: 'dock',
            position: [dock.x || 0, dock.y || 0, dock.z || 0],
            rotation: dock.rotation || 0,
            dimensions: [dock.length / 10 || 25, 2.4, dock.depth / 2 || 12],
            name: dock.name
          }));

          const areaPlacements: Placement[] = areasData
            .filter((area: any) => area.id?.toString() !== currentId)
            .map((area: any) => ({
              id: area.id,
              type: (area.type === 'Yard' ? 'yard' : 'warehouse') as any,
              position: [area.x || 0, area.y || 0, area.z || 0] as [number, number, number],
              rotation: area.rotation || 0,
              dimensions: area.type === 'Yard' ? [30, 5, 30] : [20, 10, 25],
              name: area.location
            }));

          setExistingAreas([...dockPlacements, ...areaPlacements]);
        } catch (error) {
          console.error('[StorageAreaFormFields] Error fetching obstacles:', error);
        }
      };
      fetchObstacles();
    }
  }, [isModalOpen, form, dockContainer, storageAreaContainer]);

  const storageType = form.watch('type');
  const x = form.watch('x') || 0;
  const y = form.watch('y') || 0;
  const z = form.watch('z') || 0;
  const rotation = form.watch('rotation') || 0;

  return (
    <FormFieldSet legend={t('storageArea.form.sections.basicInfo')}>
      <FormSelectField
        control={form.control}
        name="type"
        label={t('storageArea.form.fields.type')}
        required
        disabled={isSubmitting}
        options={[
          { value: 'Yard', label: t('storageArea.form.typeOptions.yard') },
          { value: 'Warehouse', label: t('storageArea.form.typeOptions.warehouse') },
        ]}
      />

      <FormInputField
        control={form.control}
        name="location"
        label={t('storageArea.form.fields.location')}
        required
        disabled={isSubmitting}
        placeholder={t('storageArea.form.placeholders.location')}
      />

      <div className="pt-2">
        <Label className="text-sm font-medium mb-2 block">{t('storageArea.form.fields.3dPlacement')}</Label>
        <div className="flex items-center gap-4 p-3 border rounded-lg bg-slate-50">
          <div className="flex-1">
            <p className="text-xs text-muted-foreground mb-1">
              {x !== 0 || z !== 0
                ? `${t('storageArea.form.descriptions.placedAt')}: X:${x.toFixed(1)} Z:${z.toFixed(1)}`
                : t('storageArea.form.descriptions.notPlaced')}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => setIsModalOpen(true)}
          >
            <Box className="w-4 h-4" />
            {t('storageArea.form.buttons.placeIn3D')}
          </Button>

          {isModalOpen && (
            <Placement3DModal
              isOpen={isModalOpen}
              onClose={() => setIsModalOpen(false)}
              placementType={storageType.toLowerCase() as any}
              initialPosition={[x, y, z]}
              initialRotation={rotation}
              existingPlacements={existingAreas}
              onSave={(pos, rot) => {
                form.setValue('x', pos[0], { shouldDirty: true });
                form.setValue('y', pos[1], { shouldDirty: true });
                form.setValue('z', pos[2], { shouldDirty: true });
                form.setValue('rotation', rot, { shouldDirty: true });
                setIsModalOpen(false);
              }}
            />
          )}
        </div>
      </div>
    </FormFieldSet>
  );
}

function StorageAreaCapacityFields({ form, isSubmitting }: StorageAreaFormFieldsProps) {
  const { t } = useTranslation();
  return (
    <FormFieldSet legend={t('storageArea.form.sections.capacity')}>
      <div className="grid grid-cols-2 gap-4">
        <FormInputField
          control={form.control}
          name="maxCapacityTEU"
          label={t('storageArea.form.fields.maxCapacity')}
          type="number"
          step="1"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="currentOccupancyTEU"
          label={t('storageArea.form.fields.currentOccupancy')}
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
  const { t } = useTranslation();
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
    <FormFieldSet legend={t('storageArea.form.sections.dockAssociation')}>
      <FormField
        control={form.control}
        name="associatedDocks"
        render={({ fieldState }) => (
          <div className="space-y-3">

            <FormSwitchField
              control={form.control}
              name="servesAllDocks"
              label={t('storageArea.form.fields.servesAllDocks')}
              description={t('storageArea.form.descriptions.servesAllDocks')}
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
                          ? t('storageArea.form.loadingDocks')
                          : availableDocks.length === 0
                            ? t('storageArea.form.allDocksSelected')
                            : t('storageArea.form.selectDocks')}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>

                    <PopoverContent className="w-[400px] p-0 bg-white">
                      <Command>
                        <CommandInput placeholder={t('storageArea.form.searchDocksPlaceholder')} />
                        <CommandList>
                          <CommandEmpty>{t('storageArea.form.noDocksFound')}</CommandEmpty>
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
                    <Label>{t('storageArea.form.fields.associatedDocksDistances')}</Label>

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
                              {t('storageArea.form.fields.distance')}:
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
