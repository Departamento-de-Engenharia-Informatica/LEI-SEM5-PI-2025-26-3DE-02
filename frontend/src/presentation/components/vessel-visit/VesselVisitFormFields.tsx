import { UseFormReturn } from 'react-hook-form';
import { VesselVisitValidationData } from '@/domain/vessel-visit/validation/vesselVisitValidation';
import { CrewMemberFields } from './CrewMemberFields';
import { CargoManifestFields } from './CargoManifestFields';
import { FormInputField } from '@/presentation/components/shared/FormFields';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { FormComboboxField } from '@/presentation/components/shared/FormComboboxField';
import { vesselRecordContainer } from '@/infrastructure/vessel-record/di/vesselRecordContainer';

interface VesselVisitFormFieldsProps {
  form: UseFormReturn<VesselVisitValidationData>;
  isSubmitting: boolean;
  isEditing: boolean;
}

export function VesselVisitFormFields({
  form,
  isSubmitting,
  isEditing,
}: VesselVisitFormFieldsProps) {
  return (
    <div className="space-y-6">
      <VesselVisitVesselRecordField form={form} isSubmitting={isSubmitting} isEditing={isEditing} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInputField
          control={form.control}
          name="estimatedArrival"
          label="Estimated Arrival"
          type="datetime-local"
          disabled={isSubmitting}
          required
        />

        <FormInputField
          control={form.control}
          name="estimatedDeparture"
          label="Estimated Departure"
          type="datetime-local"
          disabled={isSubmitting}
          required
        />
      </div>

      {!isEditing && (
        <>
          <CrewMemberFields form={form} isSubmitting={isSubmitting} />
          <CargoManifestFields form={form} isSubmitting={isSubmitting} />
        </>
      )}
    </div>
  );
}

function VesselVisitVesselRecordField({
  form,
  isSubmitting,
  isEditing,
}: VesselVisitFormFieldsProps) {
  const { data: vesselRecords = [], isLoading: isLoadingVesselRecords } = useQuery({
    queryKey: ['vesselRecords'],
    queryFn: () => vesselRecordContainer.getAllVesselRecordsUseCase().execute(),
  });

  const vesselRecordsOptions = useMemo(
    () =>
      vesselRecords
        .filter((record) => record.imoNumber !== undefined)
        .map((record) => ({
          value: record.imoNumber as string,
          label: record.name,
          searchTerms: [String(record.imoNumber), record.name, record.vesselOperator || ''].filter(
            Boolean,
          ),
        })),
    [vesselRecords],
  );

  return (
    <>
      {!isEditing && (
        <FormComboboxField
          control={form.control}
          name="imoNumber"
          label="Vessel Record"
          required
          options={vesselRecordsOptions}
          placeholder="Select a Vessel Record"
          searchPlaceholder="Search by IMO Number, name or operator..."
          isLoading={isLoadingVesselRecords}
          loadingText="Loading vessel records..."
          disabled={isSubmitting}
        />
      )}
    </>
  );
}
