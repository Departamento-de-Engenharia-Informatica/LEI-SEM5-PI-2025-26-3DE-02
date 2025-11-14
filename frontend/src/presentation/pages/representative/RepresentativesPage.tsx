import { useState } from 'react';
import {
  Representative,
  useRepresentativeList,
  RepresentativeErrorState,
  RepresentativeLoadingState,
  RepresentativeListHeader,
  RepresentativeTable,
  RepresentativeFormDialog,
  representativeContainer,
} from '@/modules/representative';
import { useToggleStatus } from '@/presentation/hooks/useToggleStatusMutation';

export function RepresentativesPage() {
  const {
    representatives,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useRepresentativeList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedRepresentative, setSelectedRepresentative] = useState<Representative | null>(null);

  const toggleStatus = useToggleStatus({
    queryKey: 'representatives',
    entityName: 'Representative',
    toggleFn: ({ citizenId, status }) =>
      status === 'Active'
        ? representativeContainer.deactivateRepresentativeUseCase().execute(citizenId)
        : representativeContainer.activateRepresentativeUseCase().execute(citizenId),
  });

  const handleOpenCreateDialog = () => {
    setSelectedRepresentative(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (representative: Representative) => {
    setSelectedRepresentative(representative);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedRepresentative(null);
    }
  };

  const handleToggleStatus = (representative: Representative) => {
    toggleStatus.mutate({
      citizenId: representative.citizenId,
      status: representative.status
    });
  };

  if (isLoading) {
    return <RepresentativeLoadingState />;
  }

  if (isError) {
    return <RepresentativeErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <RepresentativeListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <RepresentativeTable
        representatives={representatives}
        onRowClick={handleOpenEditDialog}
        onToggleStatus={handleToggleStatus}
        isToggling={toggleStatus.isPending}
      />

      <RepresentativeFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        representative={selectedRepresentative}
      />
    </div>
  );
}

export default RepresentativesPage;

