import { vesselTypeSchema, vesselTypeDefaultValues } from '@/schemas/vesselTypeSchema';
import { useEntityForm } from '@/hooks/useEntityForm';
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
import { vesselTypeService, VesselType } from '@/services/vesselTypeService';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

interface VesselTypeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vesselType?: VesselType | null;
}

export function VesselTypeFormDialog({
  open,
  onOpenChange,
  vesselType,
}: VesselTypeFormDialogProps) {
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: vesselTypeSchema,
    defaultValues: vesselTypeDefaultValues,
    entity: vesselType,
    service: vesselTypeService,
    queryKey: 'vesselTypes',
    entityName: 'Vessel Type',
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-white p-6 rounded-xl shadow-2xl">
        <DialogHeader>
          <DialogTitle>{vesselType ? 'Edit Vessel Type' : 'Create Vessel Type'}</DialogTitle>
          <DialogDescription>
            {vesselType
              ? 'Update vessel type details'
              : 'Enter details to register a new vessel type'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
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
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description *</FormLabel>
                    <FormControl>
                      <textarea
                        {...field}
                        rows={3}
                        className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              </div>

              <div className="col-span-2 border p-4 rounded-md bg-gray-50">

                <div className="flex gap-4">
                  <FormField
                    control={form.control}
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
                    control={form.control}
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
                    control={form.control}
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
                </div>
              </div>

              <div className="col-span-2 border p-4 rounded-md bg-gray-50">

                <div className="flex gap-4">
                  <FormField
                    control={form.control}
                    name="maxNumberOfRows"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Rows *</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" disabled={isSubmitting} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="maxNumberOfBays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Bays *</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" disabled={isSubmitting} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="maxNumberOfTiers"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Tiers *</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" disabled={isSubmitting} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="capacity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Capacity (TEU) *</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" disabled={isSubmitting} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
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
                  <LoadingSpinner text={vesselType ? 'Updating...' : 'Creating...'} />
                ) : vesselType ? (
                  'Save Changes'
                ) : (
                  'Create Type'
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
