import { useState } from 'react';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';
import { useVesselVisitList } from '@/presentation/hooks/vessel-visit/useVesselVisitList';
import { VesselVisitErrorState } from '@/presentation/components/vessel-visit/VesselVisitErrorState';
import { VesselVisitLoadingState } from '@/presentation/components/vessel-visit/VesselVisitLoadingState';
import { VesselVisitListHeader } from '@/presentation/components/vessel-visit/VesselVisitListHeader';
import { VesselVisitTable } from '@/presentation/components/vessel-visit/VesselVisitTable';
import { VesselVisitFormDialog } from '@/presentation/components/vessel-visit/VesselVisitFormDialog';
import { ManageCrewMembersDialog } from '@/presentation/components/vessel-visit/ManageCrewMembersDialog';
import { ManageCargoManifestsDialog } from '@/presentation/components/vessel-visit/ManageCargoManifestsDialog';
import { VesselVisitDecisionDialog } from '@/presentation/components/vessel-visit/VesselVisitDecisionDialog';
import { useAuth } from '@/contexts/AuthContext';
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer';
import { toast } from '@/presentation/hooks/use-toast';
import { displayImo } from '@/presentation/utils/format';
import { useQueryClient } from '@tanstack/react-query';

export function VesselVisitsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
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
  const [crewDialogOpen, setCrewDialogOpen] = useState(false);
  const [manifestDialogOpen, setManifestDialogOpen] = useState(false);
  const [decisionDialogOpen, setDecisionDialogOpen] = useState(false);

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

  const handleManageCrew = (vesselVisit: VesselVisit) => {
    setSelectedVesselVisit(vesselVisit);
    setCrewDialogOpen(true);
  };

  const handleManageManifests = (vesselVisit: VesselVisit) => {
    setSelectedVesselVisit(vesselVisit);
    setManifestDialogOpen(true);
  };

  const handleSubmit = async (vesselVisit: VesselVisit) => {
    try {
      const submitUseCase = vesselVisitContainer.submitVesselVisitUseCase();
      await submitUseCase.execute(vesselVisit.id);

      await queryClient.invalidateQueries({ queryKey: ['vesselVisits'] });

      toast({
        title: '✅ Vessel visit submitted',
        description: `Vessel visit ${displayImo(vesselVisit.imoNumber)} has been submitted for review.`,
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });
    } catch (error: any) {
      let message = 'Failed to submit vessel visit.';
      if (error?.response?.data?.message) message = error.response.data.message;
      else if (error?.response?.data?.detail) message = error.response.data.detail;
      else if (error?.response?.data?.errors)
        message = Object.values(error.response.data.errors).join(', ');
      else if (error?.message) message = error.message;

      toast({
        title: '❌ Error',
        description: message,
        variant: 'destructive',
        duration: 5000,
      });
    }
  };

  const handleReview = (vesselVisit: VesselVisit) => {
    setSelectedVesselVisit(vesselVisit);
    setDecisionDialogOpen(true);
  };

  const handleDecisionDialogClose = (open: boolean) => {
    setDecisionDialogOpen(open);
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
        onManageCrew={handleManageCrew}
        onManageManifests={handleManageManifests}
        onSubmit={handleSubmit}
        onReview={handleReview}
        userRole={user?.role}
      />

      <VesselVisitFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        vesselVisit={selectedVesselVisit}
      />

      {selectedVesselVisit && (
        <>
          <ManageCrewMembersDialog
            open={crewDialogOpen}
            onOpenChange={setCrewDialogOpen}
            vesselVisit={selectedVesselVisit}
          />

          <ManageCargoManifestsDialog
            open={manifestDialogOpen}
            onOpenChange={setManifestDialogOpen}
            vesselVisit={selectedVesselVisit}
          />

          <VesselVisitDecisionDialog
            open={decisionDialogOpen}
            onOpenChange={handleDecisionDialogClose}
            vesselVisit={selectedVesselVisit}
          />
        </>
      )}
    </div>
  );
}

export default VesselVisitsPage;

