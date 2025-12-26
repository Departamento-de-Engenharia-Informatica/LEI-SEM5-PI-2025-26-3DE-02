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
import { Check, ChevronsUpDown, X, Map, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Placement3DModal } from '@/presentation/components/3d/editor/Placement3DModal';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { storageAreaContainer } from '@/infrastructure/storage-area/di/storageAreaContainer';
import { Placement } from '@/presentation/components/3d/editor/PlacementEditor';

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
  const { t } = useTranslation();

  return (
    <FormInputField
      control={form.control}
      name="name"
      label={t('dock.fields.name')}
      required
      disabled={isSubmitting}
    />
  );
}

function DockLocationFields({ form, isSubmitting }: DockFormFieldsProps) {
  const { t } = useTranslation();
  const [showPlacementModal, setShowPlacementModal] = useState(false);
  const [showAdvancedCoords, setShowAdvancedCoords] = useState(false);
  const [existingPlacements, setExistingPlacements] = useState<Placement[]>([]);

  // Fetch existing docks and storage areas for collision detection
  useEffect(() => {
    if (showPlacementModal) {
      const fetchObstacles = async () => {
        try {
          const [docks, storageAreas] = await Promise.all([
            dockContainer.getAllDocksUseCase().execute(),
            storageAreaContainer.getAllStorageAreasUseCase().execute()
          ]);

          const currentId = (form.getValues() as any).id?.toString();

          // Convert docks to placements
          const dockPlacements: Placement[] = docks
            .filter(dock => dock.id?.toString() !== currentId)
            .map(dock => ({
              id: dock.id ? dock.id.toString() : `dock-${Math.random()}`,
              type: 'dock',
              position: [dock.x, dock.y, dock.z],
              rotation: dock.rotation || 0,
              dimensions: [dock.length / 10 || 25, 2.4, dock.depth / 2 || 12],
              name: dock.name
            }));

          // Convert storage areas to placements
          const areaPlacements: Placement[] = storageAreas.map(area => ({
            id: area.id,
            type: (area.type === 'Yard' ? 'yard' : 'warehouse') as any,
            position: [area.x || 0, area.y || 0, area.z || 0],
            rotation: area.rotation || 0,
            dimensions: area.type === 'Yard' ? [30, 5, 30] : [20, 10, 25],
            name: area.location
          }));

          setExistingPlacements([...dockPlacements, ...areaPlacements]);
        } catch (error) {
          console.error('Failed to load existing obstacles:', error);
        }
      };

      fetchObstacles();
    }
  }, [showPlacementModal, form, dockContainer, storageAreaContainer]);

  // Check if position has been set via 3D placement
  const currentX = form.watch('x');
  const currentY = form.watch('y');
  const currentZ = form.watch('z');
  const currentRotation = form.watch('rotation');
  const hasPosition = currentX !== 0 || currentY !== 0 || currentZ !== 0 || currentRotation !== 0;

  const handlePlacementSave = (position: [number, number, number], rotation: number) => {
    form.setValue('x', Math.round(position[0]), { shouldValidate: true });
    form.setValue('y', Math.round(position[1]), { shouldValidate: true });
    form.setValue('z', Math.round(position[2]), { shouldValidate: true });
    form.setValue('rotation', rotation, { shouldValidate: true });
    setShowPlacementModal(false);
  };

  return (
    <FormFieldSet legend={t('dock.sections.location')} className="bg-gray-50">
      <div className="grid grid-cols-2 gap-4">
        <FormInputField
          control={form.control}
          name="terminal"
          label={t('dock.fields.terminal')}
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="berth"
          label={t('dock.fields.berth')}
          required
          disabled={isSubmitting}
        />
      </div>

      {/* 3D Placement Button */}
      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-medium text-blue-900">
              {t('dock.placement.title', '3D Position')}
            </h4>
            <p className="text-sm text-blue-700 mt-1">
              {hasPosition
                ? t('dock.placement.positionSet', 'Position set: X={{x}}m, Y={{y}}m, Z={{z}}m, R={{r}}°', {
                  x: currentX,
                  y: currentY,
                  z: currentZ,
                  r: Math.round(currentRotation * 180 / Math.PI)
                })
                : t('dock.placement.hint', 'Click to place the dock in the 3D view')}
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setShowPlacementModal(true)}
            disabled={isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Map className="w-4 h-4 mr-2" />
            {hasPosition
              ? t('dock.placement.edit', 'Edit Position')
              : t('dock.placement.place', 'Place in 3D View')}
          </Button>
        </div>
      </div>

      {/* Collapsible Manual Coordinate Input */}
      <div className="mt-4">
        <button
          type="button"
          onClick={() => setShowAdvancedCoords(!showAdvancedCoords)}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800"
        >
          <ChevronDown className={`w-4 h-4 transition-transform ${showAdvancedCoords ? 'rotate-180' : ''}`} />
          {t('dock.placement.manualEntry', 'Manual coordinate entry')}
        </button>

        {showAdvancedCoords && (
          <div className="grid grid-cols-4 gap-4 mt-3 p-3 bg-gray-100 rounded-lg">
            <FormInputField
              control={form.control}
              name="x"
              label={t('dock.fields.x')}
              type="number"
              step="1"
              required
              disabled={isSubmitting}
            />
            <FormInputField
              control={form.control}
              name="y"
              label={t('dock.fields.y')}
              type="number"
              step="1"
              required
              disabled={isSubmitting}
            />
            <FormInputField
              control={form.control}
              name="z"
              label={t('dock.fields.z')}
              type="number"
              step="1"
              required
              disabled={isSubmitting}
            />
            <FormInputField
              control={form.control}
              name="rotation"
              label={t('dock.fields.rotation', 'Rotation (rad)')}
              type="number"
              step="0.01"
              required
              disabled={isSubmitting}
            />
          </div>
        )}
      </div>

      {/* 3D Placement Modal */}
      <Placement3DModal
        isOpen={showPlacementModal}
        onClose={() => setShowPlacementModal(false)}
        onSave={handlePlacementSave}
        placementType="dock"
        initialPosition={hasPosition ? [currentX, currentY, currentZ] : undefined}
        initialRotation={currentRotation}
        existingPlacements={existingPlacements}
      />
    </FormFieldSet>
  );
}

function DockSpecificationsFields({ form, isSubmitting }: DockFormFieldsProps) {
  const { t } = useTranslation();

  return (
    <FormFieldSet legend={t('dock.sections.specifications')}>
      <div className="grid grid-cols-3 gap-4">
        <FormInputField
          control={form.control}
          name="length"
          label={t('dock.fields.length')}
          type="number"
          step="0.01"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="depth"
          label={t('dock.fields.depth')}
          type="number"
          step="0.01"
          required
          disabled={isSubmitting}
        />
        <FormInputField
          control={form.control}
          name="maxDraft"
          label={t('dock.fields.maxDraft')}
          type="number"
          step="0.01"
          required
          disabled={isSubmitting}
        />
      </div>

      <FormInputField
        control={form.control}
        name="numberOfSTSCranes"
        label={t('dock.fields.numberOfSTSCranes')}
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

  const { t } = useTranslation();

  return (
    <FormFieldSet legend={t('dock.sections.allowedVesselTypes')}>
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
                  ? t('dock.vesselTypes.loading')
                  : availableVesselTypes.length === 0
                    ? t('dock.vesselTypes.allSelected')
                    : t('dock.vesselTypes.select')}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0 bg-white">
              <Command>
                <CommandInput placeholder={t('dock.vesselTypes.searchPlaceholder')} />
                <CommandList>
                  <CommandEmpty>{t('dock.vesselTypes.noFound')}</CommandEmpty>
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