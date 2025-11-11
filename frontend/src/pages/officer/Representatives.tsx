import { Representative, representativeService } from '@/services/representativeService';
import { useEntityList } from '@/hooks/useEntityList';
import { useFormDialog } from '@/hooks/useFormDialog';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from '@/components/ui/table';
import { RepresentativeFormDialog } from '@/components/forms/RepresentativeForm';
import { EntityListHeader } from '@/components/shared/EntityListHeader';
import { useToggleStatus } from '@/hooks/useToggleStatusMutation';
import { Badge } from '@/components/ui/badge';

export default function Representatives() {
  const {
    filteredData: representatives,
    isLoading,
    isError,
    searchQuery,
    setSearchQuery,
  } = useEntityList({
    queryKey: 'representatives',
    queryFn: representativeService.getAll,
    searchFields: ['name', 'email', 'citizenId', 'nationality'],
  });

  const formDialog = useFormDialog<Representative>();

  console.log(formDialog);

  const toggleStatus = useToggleStatus({
    queryKey: 'representatives',
    entityName: 'Representative',
    toggleFn: ({ citizenId, status }) =>
      status === 'Active'
        ? representativeService.deactivateRepresentative(citizenId)
        : representativeService.activateRepresentative(citizenId),
  });

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading representatives..." />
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
        title="Representative Management"
        description="Monitor and manage all representatives operations"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={formDialog.openCreate}
        addButtonText="Register Representative"
        searchPlaceholder="Search by name or email..."
        icon={User}
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Citizen Id</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Nationality</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone Number</TableHead>
              <TableHead>Organization</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {representatives.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  No representatives found
                </TableCell>
              </TableRow>
            ) : (
              representatives.map((r) => (
                <TableRow
                  key={r.citizenId}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => formDialog.openEdit(r)}
                >
                  <TableCell className="font-medium">{r.citizenId}</TableCell>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell>{r.nationality}</TableCell>
                  <TableCell>{r.email}</TableCell>
                  <TableCell>{r.phoneNumber}</TableCell>
                  <TableCell>{r.shippingAgentOrganization?.id || 'N/A'}</TableCell>
                  <TableCell>
                    {r.status ? (
                      <Badge
                        variant="outline"
                        className={
                          r.status === "Active"
                            ? 'bg-green-100 text-green-800 border-green-200'
                            : 'bg-red-100 text-red-800 border-red-200'
                        }
                      >
                        {r.status}
                      </Badge>
                    ) : (
                      <Badge variant="secondary">N/A</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      className="gap-2 px-2 py-1 text-base font-semibold bg-blue-200 text-blue-900 hover:bg-blue-300 rounded-lg"
                      variant={r.status === 'Active' ? 'destructive' : 'default'}
                      size="sm"
                      disabled={toggleStatus.isPending}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleStatus.mutate({ citizenId: r.citizenId, status: r.status });
                      }}
                    >
                      {r.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <RepresentativeFormDialog
        open={formDialog.open}
        onOpenChange={formDialog.setOpen}
        representative={formDialog.selectedEntity}
      />
    </div>
  );
}