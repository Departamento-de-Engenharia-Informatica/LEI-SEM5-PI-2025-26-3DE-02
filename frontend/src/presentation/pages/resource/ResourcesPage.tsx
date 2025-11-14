import { useState } from 'react';
import {
  Resource,
  ResourceStatus,
  useResourceList,
  ResourceErrorState,
  ResourceLoadingState,
  ResourceListHeader,
  ResourceTable,
  ResourceFormDialog,
  resourceContainer,
} from '@/modules/resource';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/presentation/hooks/use-toast';

export function ResourcesPage() {
  const {
    resources,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useResourceList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const changeStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ResourceStatus }) =>
      resourceContainer.changeResourceStatusUseCase().execute(id, status),
    onSuccess: (data) => {
      toast({
        title: '✅ Status Updated',
        description: `Resource status changed to ${data.status}`,
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || 'Failed to update status';
      toast({
        title: '❌ Error',
        description: message,
        variant: 'destructive',
        duration: 5000,
      });
    },
  });

  const handleOpenCreateDialog = () => {
    setSelectedResource(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (resource: Resource) => {
    setSelectedResource(resource);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedResource(null);
    }
  };

  const handleStatusChange = (id: number, status: ResourceStatus, e: React.MouseEvent) => {
    e.stopPropagation();
    changeStatusMutation.mutate({ id, status });
  };

  if (isLoading) {
    return <ResourceLoadingState />;
  }

  if (isError) {
    return <ResourceErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <ResourceListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <ResourceTable
        resources={resources}
        onRowClick={handleOpenEditDialog}
        onStatusChange={handleStatusChange}
        isChangingStatus={changeStatusMutation.isPending}
      />

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        resource={selectedResource}
      />
    </div>
  );
}

export default ResourcesPage;

