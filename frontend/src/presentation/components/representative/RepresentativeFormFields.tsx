import { UseFormReturn } from 'react-hook-form';
import { FormInputField } from '@/presentation/components/shared/FormFields';
import { RepresentativeValidationData } from '@/modules/representative';

interface RepresentativeFormFieldsProps {
    form: UseFormReturn<RepresentativeValidationData>;
    isSubmitting: boolean;
    isEditing: boolean;
}

export function RepresentativeFormFields({ form, isSubmitting, isEditing }: RepresentativeFormFieldsProps) {
    return (
        <>
            {!isEditing && (
                <FormInputField
                    control={form.control}
                    name="citizenId"
                    label="Citizen ID"
                    type="number"
                    required
                    disabled={isSubmitting}
                />
            )}

            <FormInputField
                control={form.control}
                name="name"
                label="Name"
                required
                disabled={isSubmitting}
            />

            <FormInputField
                control={form.control}
                name="nationality"
                label="Nationality"
                required
                disabled={isSubmitting}
            />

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
                name="phoneNumber"
                label="Phone Number"
                required
                disabled={isSubmitting}
            />
        </>
    );
}