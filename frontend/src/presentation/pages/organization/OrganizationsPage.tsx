import { useState } from 'react';
import {
  Organization,
  useOrganizationList,
  OrganizationErrorState,
  OrganizationLoadingState,
  OrganizationListHeader,
  OrganizationTable,
  OrganizationFormDialog,
} from '@/modules/organization';
import { ManageRepresentativesDialog } from '@/modules/representative';

export function OrganizationsPage() {
  const {
    organizations,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  } = useOrganizationList();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedOrganization, setSelectedOrganization] = useState<Organization | null>(null);
  const [openManageReps, setOpenManageReps] = useState(false);
  const [selectedOrgForReps, setSelectedOrgForReps] = useState<Organization | null>(null);

  const handleOpenCreateDialog = () => {
    setSelectedOrganization(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (organization: Organization) => {
    setSelectedOrganization(organization);
    setDialogOpen(true);
  };

  const handleCloseDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setSelectedOrganization(null);
    }
  };

  const handleManageReps = (org: Organization, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedOrgForReps(org);
    setOpenManageReps(true);
  };

  if (isLoading) {
    return <OrganizationLoadingState />;
  }

  if (isError) {
    return <OrganizationErrorState error={error as Error} />;
  }

  return (
    <div className="space-y-6">
      <OrganizationListHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleOpenCreateDialog}
      />

      <OrganizationTable
        organizations={organizations}
        onRowClick={handleOpenEditDialog}
        onManageRepresentatives={handleManageReps}
      />

      <OrganizationFormDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        organization={selectedOrganization}
      />

      {selectedOrgForReps && (
        <ManageRepresentativesDialog
          open={openManageReps}
          onOpenChange={setOpenManageReps}
          organization={selectedOrgForReps}
        />
      )}
    </div>
  );
}

export default OrganizationsPage;

