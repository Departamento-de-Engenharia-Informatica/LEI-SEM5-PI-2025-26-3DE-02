import { useState } from 'react';
import { VesselRecord } from '@/modules/vessel-record';
import { useVesselRecordList } from '@/presentation/hooks/vessel-record/useVesselRecordList';
import { VesselRecordErrorState } from '@/presentation/components/vessel-record/VesselRecordErrorState';
import { VesselRecordLoadingState } from '@/presentation/components/vessel-record/VesselRecordLoadingState';
import { VesselRecordListHeader } from '@/presentation/components/vessel-record/VesselRecordListHeader';
import { VesselRecordTable } from '@/presentation/components/vessel-record/VesselRecordTable';
import { VesselRecordFormDialog } from '@/presentation/components/vessel-record/VesselRecordFormDialog';

export function VesselRecordsPage() {
  const {
    vesselRecords,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useVesselRecordList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedVesselRecord, setSelectedVesselRecord] = useState<VesselRecord | null>(null);

  const handleOpenCreateDialog = () => {
    setSelectedVesselRecord(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (vesselRecord: VesselRecord) => {
    setSelectedVesselRecord(vesselRecord);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedVesselRecord(null);
    }
  };

  if (isLoading) {
    return <VesselRecordLoadingState />;
  }

  if (isError) {
    return <VesselRecordErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <VesselRecordListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <VesselRecordTable
        vesselRecords={vesselRecords}
        onRowClick={handleOpenEditDialog}
      />

      <VesselRecordFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        vesselRecord={selectedVesselRecord}
      />
    </div>
  );
}

export default VesselRecordsPage;

