import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { VesselRecord, vesselRecordService } from '@/services/vesselRecordService';
import { vesselTypeService } from '@/services/vesselTypeService';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const vesselRecordSchema = z.object({
  imoNumber: z.string().regex(/^\d{6}$/, 'IMO Number must be exactly 6 digits'),
  name: z
    .string()
    .min(1, 'Vessel Record name is required')
    .max(100, 'Name must be at most 100 characters'),
  vesselOwner: z
    .string()
    .min(1, 'Vessel Owner is required')
    .max(100, 'Vessel Owner must be at most 100 characters'),
  vesselOperator: z
    .string()
    .min(1, 'Vessel Operator is required')
    .max(100, 'Vessel Operator must be at most 100 characters'),
  length: z.coerce.number().min(0.01, 'Length must be at least 1'),
  beam: z.coerce.number().min(0.01, 'Beam must be at least 1'),
  draft: z.coerce.number().min(0.01, 'Draft must be at least 1'),
  vesselTypeId: z.coerce.number().min(1, 'Vessel Type is required'),
});

type VesselRecordFormValues = z.infer<typeof vesselRecordSchema>;

interface VesselRecordFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vesselRecord?: VesselRecord | null;
}

export function VesselRecordFormDialog({
  open,
  onOpenChange,
  vesselRecord,
}: VesselRecordFormDialogProps) {
  const { toast } = useToast();

  const queryClient = useQueryClient();

  const form = useForm<VesselRecordFormValues>({
    resolver: zodResolver(vesselRecordSchema),
    defaultValues: {
      imoNumber: '',
      name: '',
      vesselOwner: '',
      vesselOperator: '',
      length: 0,
      beam: 0,
      draft: 0,
      vesselTypeId: 0,
    },
  });

  const { isSubmitting: isFormProcessing } = form.formState;

  useEffect(() => {
    if (vesselRecord) {
      const imoDigits = vesselRecord.imoNumber?.replace(/^IMO\s*/, '').substring(0, 6) || '';
      form.reset({ ...vesselRecord, imoNumber: imoDigits });
    } else {
      form.reset({
        imoNumber: '',
        name: '',
        vesselOwner: '',
        vesselOperator: '',
        length: 0,
        beam: 0,
        draft: 0,
        vesselTypeId: 0,
      });
    }
  }, [vesselRecord, form, open]);

  const mutation = useMutation({
    mutationFn: (data: VesselRecordFormValues) => {
      if (vesselRecord?.imoNumber) {
        return vesselRecordService.update({ ...data, imoNumber: vesselRecord.imoNumber });
      }
      return vesselRecordService.create(data);
    },
    onSuccess: async (_savedData, variables) => {
      toast({
        title: `✅ Vessel Record ${vesselRecord ? 'updated' : 'created'}`,
        description: `${variables.name} was successfully saved.`,
        variant: 'default',
        duration: 3000,
        className: 'bg-green-50 border-green-200',
      });
      await queryClient.invalidateQueries({ queryKey: ['vesselRecords'] });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: any) => {
      let errorMessage = 'An unexpected error occurred';
      if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error?.response?.data?.errors) {
        errorMessage = Object.values(error.response.data.errors).join(', ');
      } else if (error?.message) {
        errorMessage = error.message;
      }

      toast({
        title: '❌ Error',
        description: errorMessage,
        variant: 'destructive',
        duration: 5000,
      });
    },
  });

  const onSubmit: SubmitHandler<VesselRecordFormValues> = (data) => {
    mutation.mutate(data);
  };

  const isSubmitting = mutation.isPending || isFormProcessing;

  const { data: vesselTypes = [], isLoading: isLoadingTypes } = useQuery({
    queryKey: ['vesselTypes'],
    queryFn: () => vesselTypeService.getAll(),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-white p-6 rounded-xl shadow-2xl">
        <DialogHeader>
          <DialogTitle>{vesselRecord ? 'Edit Vessel Record' : 'Create Vessel Record'}</DialogTitle>
          <DialogDescription>
            {vesselRecord
              ? 'Update vessel record details'
              : 'Enter details to register a new vessel record'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="imoNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>IMO Number (6 digits) *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={6}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, '');
                          if (value.length <= 6) field.onChange(value);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vesselOwner"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vessel Owner *</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vesselOperator"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vessel Operator *</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="length"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Length (m) *</FormLabel>
                    <FormControl>
                      <Input {...field} type="number" step="0.01" disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="beam"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Beam (m) *</FormLabel>
                    <FormControl>
                      <Input {...field} type="number" step="0.01" disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="draft"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Draft (m) *</FormLabel>
                    <FormControl>
                      <Input {...field} type="number" step="0.01" disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vesselTypeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vessel Type *</FormLabel>

                    {isLoadingTypes ? (
                      <p className="text-sm text-muted-foreground">Loading types...</p>
                    ) : (
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              disabled={isSubmitting}
                              className="w-full justify-between bg-white border border-input shadow-sm focus:ring-1 focus:ring-primary"
                            >
                              {field.value
                                ? vesselTypes.find((t) => t.id === field.value)?.name
                                : 'Select a Vessel Type'}
                              <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 shrink-0" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>

                        <PopoverContent
                          className="bg-white dark:bg-slate-900 border border-input shadow-sm focus:ring-1 focus:ring-primary data-[state=open]:ring-1 data-[state=open]:ring-primary"
                          style={{ backgroundColor: 'white' }}
                        >
                          <Command
                            filter={(value, search) => {
                              const type = vesselTypes.find((t) => String(t.id) === value);
                              if (!type) return 0;

                              const searchLower = search.toLowerCase();
                              return type.name.toLowerCase().includes(searchLower) ||
                                (type.id === Number(search)) ||
                                (type.description?.toLowerCase().includes(searchLower) ?? false)
                                ? 1
                                : 0;
                            }}
                          >
                            <CommandInput placeholder="Search by Id, name or description..." />
                            <CommandList>
                              <CommandEmpty>No vessel type found.</CommandEmpty>
                              <CommandGroup>
                                {vesselTypes.map((type) => (
                                  <CommandItem
                                    key={type.id}
                                    value={String(type.id)}
                                    onSelect={(val: string) => {
                                      form.setValue('vesselTypeId', Number(val));
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        'mr-2 h-4 w-4',
                                        type.id === field.value ? 'opacity-100' : 'opacity-0',
                                      )}
                                    />
                                    {type.name}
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
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="gap-2 bg-blue-600 text-white hover:bg-primary/90"
              >
                {isSubmitting ? (
                  <LoadingSpinner text={vesselRecord ? 'Updating...' : 'Creating...'} />
                ) : vesselRecord ? (
                  'Save Changes'
                ) : (
                  'Create Record'
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}