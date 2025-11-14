import { useState } from 'react';
import {
  StorageArea,
  useStorageAreaList,
  StorageAreaErrorState,
  StorageAreaLoadingState,
  StorageAreaListHeader,
  StorageAreaTable,
  StorageAreaFormDialog,
} from "@/modules/storage-area";

export function StorageAreasPage() {
  const {
    storageAreas,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useStorageAreaList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedStorageArea, setSelectedStorageArea] = useState<StorageArea | null>(null);

  const handleOpenCreateDialog = () => {
    setSelectedStorageArea(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (storageArea: StorageArea) => {
    setSelectedStorageArea(storageArea);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedStorageArea(null);
    }
  };

  if (isLoading) {
    return <StorageAreaLoadingState />;
  }

  if (isError) {
    return <StorageAreaErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <StorageAreaListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <StorageAreaTable
        storageAreas={storageAreas}
        onRowClick={handleOpenEditDialog}
      />

      <StorageAreaFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        storageArea={selectedStorageArea}
      />
    </div>
  );
}

export default StorageAreasPage;
