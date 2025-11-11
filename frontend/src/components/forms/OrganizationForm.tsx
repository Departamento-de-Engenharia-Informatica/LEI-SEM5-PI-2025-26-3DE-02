import { Organization, organizationService } from '@/services/organizationService';
import { organizationDefaultValues, organizationSchema } from '@/schemas/organizationSchema';
import { useEntityForm } from '@/hooks/useEntityForm';
import { EntityDialog } from '@/components/shared/EntityDialog';
import { FormInputField, FormFieldSet } from '@/components/shared/FormFields';
import { FormComboboxField } from '@/components/shared/FormComboboxField';
import { FormActions } from '@/components/shared/FormActions';
import { useEntitySelect } from '@/hooks/useEntitySelect';
import { representativeService } from '@/services/representativeService';
import { useMemo } from 'react';

interface OrganizationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization?: Organization | null;
}

export function OrganizationFormDialog({
  open,
  onOpenChange,
  organization,
}: OrganizationFormDialogProps) {
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: organizationSchema,
    defaultValues: organizationDefaultValues,
    entity: organization,
    service: organizationService,
    queryKey: 'organizations',
    entityName: 'Organization',
    onSuccess: () => onOpenChange(false),
    open,
  });

  const { data: representatives, isLoading: isLoadingReps } = useEntitySelect({
    fetchFn: representativeService.getAll,
    enabled: open && !organization,
  });

  const representativeOptions = useMemo(
    () =>
      representatives.map((rep) => ({
        value: rep.citizenId,
        label: rep.name || String(rep.citizenId),
        searchTerms: [String(rep.citizenId), rep.email || ''].filter(Boolean),
      })),
    [representatives],
  );

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={organization ? 'Edit Organization' : 'Create Organization'}
      description={
        organization
          ? 'Update organization details below.'
          : 'Fill in the details to register a new organization.'
      }
      form={form}
      onSubmit={handleSubmit}
      maxWidth="max-w-xl"
    >
      <FormFieldSet legend="General Info">
        {!organization && (
          <FormInputField
            control={form.control}
            name="id"
            label="ID"
            required
            disabled={isSubmitting}
          />
        )}

        <div className="grid grid-cols-2 gap-4">
          <FormInputField
            control={form.control}
            name="legalName"
            label="Legal Name"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="alternativeName"
            label="Alternative Name"
            disabled={isSubmitting}
          />
        </div>

        <FormInputField
          control={form.control}
          name="taxNumber"
          label="Tax Number"
          required
          disabled={isSubmitting}
        />
      </FormFieldSet>

      <FormFieldSet legend="Address">
        <div className="grid grid-cols-3 gap-4">
          <FormInputField
            control={form.control}
            name="city"
            label="City"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="street"
            label="Street"
            required
            disabled={isSubmitting}
          />
          <FormInputField
            control={form.control}
            name="country"
            label="Country"
            required
            disabled={isSubmitting}
          />
        </div>
      </FormFieldSet>

      {!organization && (
        <FormComboboxField
          control={form.control}
          name="representativeId"
          label="Representative"
          required
          options={representativeOptions}
          placeholder="Select a Representative"
          searchPlaceholder="Search by ID, name, email..."
          isLoading={isLoadingReps}
          loadingText="Loading representatives..."
          disabled={isSubmitting}
        />
      )}

      <FormActions
        isSubmitting={isSubmitting}
        onCancel={() => onOpenChange(false)}
        submitText={organization ? 'Save Changes' : 'Create Organization'}
      />
    </EntityDialog>
  );
}
