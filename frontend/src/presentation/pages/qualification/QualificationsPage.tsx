import { useState } from 'react';
import {
  Qualification,
  useQualificationList,
  QualificationErrorState,
  QualificationLoadingState,
  QualificationListHeader,
  QualificationTable,
  QualificationFormDialog,
} from '@/modules/qualification';

export function QualificationsPage() {
  const {
    qualifications,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useQualificationList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedQualification, setSelectedQualification] = useState<Qualification | null>(null);

  const handleOpenCreateDialog = () => {
    setSelectedQualification(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (qualification: Qualification) => {
    setSelectedQualification(qualification);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedQualification(null);
    }
  };

  if (isLoading) {
    return <QualificationLoadingState />;
  }

  if (isError) {
    return <QualificationErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <QualificationListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <QualificationTable
        qualifications={qualifications}
        onRowClick={handleOpenEditDialog}
      />

      <QualificationFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        qualification={selectedQualification}
      />
    </div>
  );
}

export default QualificationsPage;

