import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { representativeDefaultValues, representativeSchema } from '@/schemas/representativeSchema';
import { useEntityForm } from '@/hooks/useEntityForm';
import { Representative, representativeService } from '@/services/representativeService';

interface RepresentativeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  representative?: Representative | null;
}

export function RepresentativeFormDialog({
  open,
  onOpenChange,
  representative,
}: RepresentativeFormDialogProps) {
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: representativeSchema,
    defaultValues: representativeDefaultValues,
    entity: representative,
    service: representativeService,
    queryKey: 'representatives',
    entityName: 'Representative',
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-white p-6 rounded-xl shadow-2xl">
        <DialogHeader>
          <DialogTitle>
            {representative ? 'Edit Representative' : 'Create Representative'}
          </DialogTitle>
          <DialogDescription>
            {representative
              ? 'Update representative details'
              : 'Enter details to register a new representative'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              {!representative && (
                <FormField
                  control={form.control}
                  name="citizenId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Citizen ID *</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <div className="space-y-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name *</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ''} disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="nationality"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nationality *</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ''} disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value || ''}
                        type="email"
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phoneNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number *</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ''} disabled={isSubmitting} />
                    </FormControl>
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
                  <LoadingSpinner text={representative ? 'Updating...' : 'Creating...'} />
                ) : representative ? (
                  'Save Changes'
                ) : (
                  'Create Representative'
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}