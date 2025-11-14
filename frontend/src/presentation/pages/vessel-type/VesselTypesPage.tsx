import { useState } from 'react';
import {
  VesselType,
  useVesselTypeList,
  VesselTypeErrorState,
  VesselTypeLoadingState,
  VesselTypeListHeader,
  VesselTypeTable,
  VesselTypeFormDialog,
} from "@/modules/vessel-type";

export function VesselTypesPage() {
  const {
    vesselTypes,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useVesselTypeList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedVesselType, setSelectedVesselType] = useState<VesselType | null>(null);

  const handleOpenCreateDialog = () => {
    setSelectedVesselType(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (vesselType: VesselType) => {
    setSelectedVesselType(vesselType);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedVesselType(null);
    }
  };

  if (isLoading) {
    return <VesselTypeLoadingState />;
  }

  if (isError) {
    return <VesselTypeErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <VesselTypeListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <VesselTypeTable
        vesselTypes={vesselTypes}
        onRowClick={handleOpenEditDialog}
      />

      <VesselTypeFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        vesselType={selectedVesselType}
      />
    </div>
  );
}

export default VesselTypesPage;

