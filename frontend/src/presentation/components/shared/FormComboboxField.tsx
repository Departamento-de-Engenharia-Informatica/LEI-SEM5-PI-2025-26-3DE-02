import { useState } from 'react';
import { Control, FieldPath, FieldValues } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/presentation/components/ui/form';
import { Button } from '@/presentation/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/presentation/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/presentation/components/ui/command';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ComboboxOption {
  value: string | number;
  label: string;
  searchTerms?: string[];
}

interface FormComboboxFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  options: ComboboxOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  required?: boolean;
  isLoading?: boolean;
  loadingText?: string;
  className?: string;
  onSelect?: (value: string | number) => void;
}

export function FormComboboxField<T extends FieldValues>({
  control,
  name,
  label,
  options,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  emptyText = 'No options found.',
  disabled = false,
  required = false,
  isLoading = false,
  loadingText = 'Loading...',
  className = '',
  onSelect,
}: FormComboboxFieldProps<T>) {
  const [open, setOpen] = useState(false);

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

          {isLoading ? (
            <p className="text-sm text-muted-foreground mt-2">{loadingText}</p>
          ) : options.length === 0 ? (
            <p className="text-sm text-muted-foreground mt-2">No options available</p>
          ) : (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <FormControl>
                  <Button
                    variant="outline"
                    role="combobox"
                    disabled={disabled}
                    aria-expanded={open}
                    className="w-full justify-between bg-white border border-input shadow-sm focus:ring-1 focus:ring-primary"
                  >
                    {field.value
                      ? options.find((opt) => opt.value === field.value)?.label || field.value
                      : placeholder}
                    <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 shrink-0" />
                  </Button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent className="bg-white dark:bg-slate-900 border border-input shadow-sm w-[--radix-popover-trigger-width]">
                <Command
                  filter={(value, search) => {
                    const option = options.find((opt) => String(opt.value) === value);
                    if (!option) return 0;

                    const searchLower = search.toLowerCase();
                    const labelMatch = option.label.toLowerCase().includes(searchLower);
                    const valueMatch = String(option.value).toLowerCase().includes(searchLower);
                    const termsMatch = option.searchTerms?.some(term =>
                      term.toLowerCase().includes(searchLower)
                    ) ?? false;

                    return labelMatch || valueMatch || termsMatch ? 1 : 0;
                  }}
                >
                  <CommandInput placeholder={searchPlaceholder} />
                  <CommandList>
                    <CommandEmpty>{emptyText}</CommandEmpty>
                    <CommandGroup>
                      {options.map((option) => (
                        <CommandItem
                          key={String(option.value)}
                          value={String(option.value)}
                          onSelect={(value) => {
                            const selectedValue = options.find(
                              (opt) => String(opt.value) === value
                            )?.value;

                            if (selectedValue !== undefined) {
                              field.onChange(selectedValue);
                              onSelect?.(selectedValue);
                            }
                            setOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              'mr-2 h-4 w-4',
                              option.value === field.value ? 'opacity-100' : 'opacity-0'
                            )}
                          />
                          {option.label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          )}

          <FormMessage />
        </FormItem>
      )}
    />
  );
}

