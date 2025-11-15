import { useState } from 'react';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';
import { useVesselVisitList } from '@/presentation/hooks/vessel-visit/useVesselVisitList';
import { VesselVisitErrorState } from '@/presentation/components/vessel-visit/VesselVisitErrorState';
import { VesselVisitLoadingState } from '@/presentation/components/vessel-visit/VesselVisitLoadingState';
import { VesselVisitListHeader } from '@/presentation/components/vessel-visit/VesselVisitListHeader';
import { VesselVisitTable } from '@/presentation/components/vessel-visit/VesselVisitTable';
import { VesselVisitFormDialog } from '@/presentation/components/vessel-visit/VesselVisitFormDialog';

export function VesselVisitsPage() {
  const {
    vesselVisits,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useVesselVisitList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedVesselVisit, setSelectedVesselVisit] = useState<VesselVisit | null>(null);

  const handleOpenCreateDialog = () => {
    setSelectedVesselVisit(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (vesselVisit: VesselVisit) => {
    setSelectedVesselVisit(vesselVisit);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedVesselVisit(null);
    }
  };

  if (isLoading) {
    return <VesselVisitLoadingState />;
  }

  if (isError) {
    return <VesselVisitErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <VesselVisitListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <VesselVisitTable
        vesselVisits={vesselVisits}
        onRowClick={handleOpenEditDialog}
      />

      <VesselVisitFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        vesselVisit={selectedVesselVisit}
      />
    </div>
  );
}

export default VesselVisitsPage;

