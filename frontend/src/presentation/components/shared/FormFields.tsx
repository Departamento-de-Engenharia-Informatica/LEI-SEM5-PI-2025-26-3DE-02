import { ReactNode } from 'react';
import { Control, FieldPath, FieldValues } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/presentation/components/ui/form';
import { Input } from '@/presentation/components/ui/input';

interface FormInputFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  type?: string;
  step?: string;
  rows?: number;
  className?: string;
}

export function FormInputField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  disabled = false,
  required = false,
  type = 'text',
  step,
  rows,
  className = '',
}: FormInputFieldProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>
            {label}
            {required && ' *'}
          </FormLabel>
          <FormControl>
            {rows ? (
              <textarea
                {...field}
                value={field.value ?? ''}
                rows={rows}
                placeholder={placeholder}
                disabled={disabled}
                className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            ) : (
              <Input
                {...field}
                value={field.value ?? ''}
                type={type}
                step={step}
                placeholder={placeholder}
                disabled={disabled}
              />
            )}
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

interface FormFieldSetProps {
  legend: string;
  children: ReactNode;
  columns?: number;
  className?: string;
}

export function FormFieldSet({ legend, children, columns = 1, className = '' }: FormFieldSetProps) {
  const gridClass = columns > 1 ? `grid grid-cols-${columns} gap-4` : 'space-y-2';

  return (
    <fieldset className={`space-y-0 border p-4 rounded-md ${className}`}>
      <legend className="font-semibold text-sm px-2 text-gray-700">{legend}</legend>
      <div className={gridClass}>{children}</div>
    </fieldset>
  );
}