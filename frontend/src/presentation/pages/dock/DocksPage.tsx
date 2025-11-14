import { useState } from 'react';
import {
  Dock,
  useDockList,
  DockErrorState,
  DockLoadingState,
  DockListHeader,
  DockTable,
  DockFormDialog,
} from "@/modules/dock";

export function DocksPage() {
  const {
    docks,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useDockList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDock, setSelectedDock] = useState<Dock | null>(null);

  const handleOpenCreateDialog = () => {
    setSelectedDock(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (dock: Dock) => {
    setSelectedDock(dock);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedDock(null);
    }
  };

  if (isLoading) {
    return <DockLoadingState />;
  }

  if (isError) {
    return <DockErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <DockListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <DockTable
        docks={docks}
        onRowClick={handleOpenEditDialog}
      />

      <DockFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        dock={selectedDock}
      />
    </div>
  );
}

export default DocksPage;
