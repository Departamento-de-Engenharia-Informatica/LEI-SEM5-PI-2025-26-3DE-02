import { Organization, organizationService } from '@/services/organizationService';
import { useEntityList } from '@/hooks/useEntityList';
import { useFormDialog } from '@/hooks/useFormDialog';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Building2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { OrganizationFormDialog } from '@/components/forms/OrganizationForm';
import { ManageRepresentativesDialog } from '@/components/forms/ManageRepresentativesDialog';
import { EntityListHeader } from '@/components/shared/EntityListHeader';
import { Button } from '@/components/ui/button';
import React, { useState } from 'react';

export default function Organizations() {
  const [openManageReps, setOpenManageReps] = useState(false);
  const [selectedOrgForReps, setSelectedOrgForReps] = useState<Organization | null>(null);

  const {
    filteredData: organizations,
    isLoading,
    isError,
    searchQuery,
    setSearchQuery,
  } = useEntityList({
    queryKey: 'organizations',
    queryFn: organizationService.getAll,
    searchFields: ['id', 'legalName', 'alternativeName', 'taxNumber'],
  });

  const formDialog = useFormDialog<Organization>();

  const handleManageReps = (org: Organization, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedOrgForReps(org);
    setOpenManageReps(true);
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading organizations..." />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-screen w-full items-center justify-center rounded-md border border-destructive bg-red-50 p-4 text-center text-destructive">
        <p>An error occurred while fetching data. Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <EntityListHeader
        title="Organization Management"
        description="Monitor and manage all organizations operations"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={formDialog.openCreate}
        addButtonText="Register Organization"
        searchPlaceholder="Search by id, legal and alternative name..."
        icon={Building2}
      />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Legal Name</TableHead>
            <TableHead>Alternative Name</TableHead>
            <TableHead>Tax Number</TableHead>
            <TableHead>Address</TableHead>
            <TableHead className="text-center">Representatives</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {organizations.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                No organizations found
              </TableCell>
            </TableRow>
          ) : (
            organizations.map((org) => (
              <TableRow
                key={org.id}
                onClick={() => formDialog.openEdit(org)}
                className="cursor-pointer hover:bg-gray-50"
              >
                <TableCell className="font-medium">{org.id}</TableCell>
                <TableCell>{org.legalName}</TableCell>
                <TableCell>{org.alternativeName || '-'}</TableCell>
                <TableCell>{org.taxNumber}</TableCell>
                <TableCell>
                  <div className="text-sm">
                    <div>{org.city}, {org.country}</div>
                    <div className="text-muted-foreground text-xs">{org.street}</div>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => handleManageReps(org, e)}
                    className="gap-1"
                  >
                    <Users className="h-3 w-3" />
                    <Badge variant="secondary" className="ml-1">
                      {org.representatives?.length || 0}
                    </Badge>
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <OrganizationFormDialog
        open={formDialog.open}
        onOpenChange={formDialog.setOpen}
        organization={formDialog.selectedEntity}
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