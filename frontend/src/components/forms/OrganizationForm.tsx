import { Organization, organizationService } from '@/services/organizationService';
import { organizationDefaultValues, organizationSchema } from '@/schemas/organizationSchema';
import { useEntityForm } from '@/hooks/useEntityForm';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Representative, representativeService } from '@/services/representativeService';
import { useEffect, useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { Check, ChevronsUpDown } from 'lucide-react';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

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

  const [allReps, setAllReps] = useState<Representative[]>([]);
  const [isLoadingReps, setIsLoadingReps] = useState(false);

  useEffect(() => {
    if (open && !organization) {
      setIsLoadingReps(true);
      void representativeService
        .getAll()
        .then((data) => {
          setAllReps(data);
        })
        .catch(() =>
          toast({
            title: 'Error',
            description: 'Failed to load representatives',
            variant: 'destructive',
          }),
        )
        .finally(() => setIsLoadingReps(false));
    } else {
      setAllReps([]);
    }
  }, [open, organization]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-white p-4 rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{organization ? 'Edit Organization' : 'Create Organization'}</DialogTitle>
          <DialogDescription>
            {organization
              ? 'Update organization details below.'
              : 'Fill in the details to register a new organization.'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <fieldset className="space-y-2 border p-2 rounded-md">
              <legend className="font-semibold text-sm px-2 text-gray-700">General Info</legend>
              {!organization && (
                <FormField
                  control={form.control}
                  name="id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ID *</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <div className="grid grid-cols-2 gap-2">
                <FormField
                  control={form.control}
                  name="legalName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Legal Name *</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="alternativeName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Alternative Name</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="taxNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tax Number *</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </fieldset>

            <fieldset className="space-y-2 border p-2 rounded-md">
              <legend className="font-semibold text-sm px-2 text-gray-700">Address</legend>
              <div className="grid grid-cols-3 gap-2">
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City *</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="street"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Street *</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country *</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </fieldset>

            {!organization && (
              <FormField
                control={form.control}
                name="representativeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Representative *</FormLabel>
                    {isLoadingReps ? (
                      <p className="text-sm text-muted-foreground">Loading representatives...</p>
                    ) : allReps.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No representatives available</p>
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
                                ? allReps.find((r) => r.citizenId === field.value)?.name ||
                                  field.value
                                : 'Select a Representative'}
                              <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 shrink-0" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="bg-white dark:bg-slate-900 border border-input shadow-sm">
                          <Command
                            filter={(value, search) => {
                              const rep = allReps.find((r) => String(r.citizenId) === value);
                              if (!rep) return 0;
                              const searchLower = search.toLowerCase();
                              return rep.name.toLowerCase().includes(searchLower) ||
                                String(rep.citizenId) === search ||
                                (rep.email?.toLowerCase().includes(searchLower) ?? false)
                                ? 1
                                : 0;
                            }}
                          >
                            <CommandInput placeholder="Search by ID, name, email..." />
                            <CommandList>
                              <CommandEmpty>No representative found.</CommandEmpty>
                              <CommandGroup>
                                {allReps.map((rep) => (
                                  <CommandItem
                                    key={rep.citizenId}
                                    value={String(rep.citizenId)}
                                    onSelect={(val: string) =>
                                      form.setValue('representativeId', Number(val))
                                    }
                                  >
                                    <Check
                                      className={cn(
                                        'mr-2 h-4 w-4',
                                        rep.citizenId === field.value ? 'opacity-100' : 'opacity-0',
                                      )}
                                    />
                                    {rep.name || rep.citizenId}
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
            )}

            <div className="flex justify-end gap-3 pt-2">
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
                  <LoadingSpinner text={organization ? 'Saving...' : 'Creating...'} />
                ) : organization ? (
                  'Save Changes'
                ) : (
                  'Create Organization'
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}