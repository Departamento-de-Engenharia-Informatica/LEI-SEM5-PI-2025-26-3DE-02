import { Dock, dockService } from '@/services/dockService';
import { useEntityForm } from '@/hooks/useEntityForm';
import { dockSchema, dockDefaultValues } from '@/schemas/dockSchema';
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
import { LoadingSpinner } from '@/components/ui/loading-spinner';

interface DockFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dock?: Dock | null;
}

export function DockFormDialog({ open, onOpenChange, dock }: DockFormDialogProps) {
  const { form, handleSubmit, isSubmitting } = useEntityForm({
    schema: dockSchema,
    defaultValues: dockDefaultValues,
    entity: dock,
    service: dockService,
    queryKey: 'docks',
    entityName: 'Dock',
    onSuccess: () => onOpenChange(false),
    open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-white p-6 rounded-xl shadow-2xl">
        <DialogHeader>
          <DialogTitle>{dock ? 'Edit Dock' : 'Create Dock'}</DialogTitle>
          <DialogDescription>
            {dock ? 'Update dock details' : 'Enter details to register a new dock'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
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

              <div className="col-span-2 border p-4 rounded-md bg-gray-50">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Location</h3>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <FormField
                    control={form.control}
                    name="terminal"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Terminal *</FormLabel>
                        <FormControl>
                          <Input {...field} disabled={isSubmitting} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="berth"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Berth *</FormLabel>
                        <FormControl>
                          <Input {...field} disabled={isSubmitting} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex gap-4">
                  <FormField
                    control={form.control}
                    name="x"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>X Coordinate *</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" step="0" disabled={isSubmitting} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="y"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Y Coordinate *</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" step="0" disabled={isSubmitting} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="z"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Z Coordinate *</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" step="0" disabled={isSubmitting} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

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
                  name="depth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Depth (m) *</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" step="0.01" disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="maxDraft"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Draft (m) *</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" step="0.01" disabled={isSubmitting} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="numberOfSTSCranes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Number Of STS Cranes *</FormLabel>
                    <FormControl>
                      <Input {...field} type="number" step="0.01" disabled={isSubmitting} />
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
                  <LoadingSpinner text={dock ? 'Updating...' : 'Creating...'} />
                ) : dock ? (
                  'Save Changes'
                ) : (
                  'Create Dock'
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
