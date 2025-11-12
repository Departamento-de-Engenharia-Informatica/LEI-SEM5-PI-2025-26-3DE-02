import { useEntityList } from '@/hooks/useEntityList';
import { useFormDialog } from '@/hooks/useFormDialog';
import { Layers } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from '@/components/ui/table';
import { VesselTypeFormDialog } from '@/components/forms/VesselTypeForm';
import { vesselTypeService, VesselType } from '@/services/vesselTypeService';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { EntityListHeader } from '@/components/shared/EntityListHeader';

export default function VesselTypes() {
  const {
    filteredData: vesselTypes,
    isLoading,
    isError,
    searchQuery,
    setSearchQuery,
  } = useEntityList({
    queryKey: 'vesselTypes',
    queryFn: vesselTypeService.getAll,
    searchFields: ['name', 'description'],
  });

  const formDialog = useFormDialog<VesselType>();

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading vessel types..." />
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
        title="Vessel Type Management"
        description="Monitor and manage all vessel type operations"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={formDialog.openCreate}
        addButtonText="Register Vessel Type"
        searchPlaceholder="Search by name or description..."
        icon={Layers}
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Id</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Capacity (TEU)</TableHead>
              <TableHead>Length (m)</TableHead>
              <TableHead>Beam (m)</TableHead>
              <TableHead>Draft (m)</TableHead>
              <TableHead>Configuration</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vesselTypes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  No vessel types found
                </TableCell>
              </TableRow>
            ) : (
              vesselTypes.map((v) => (
                <TableRow
                  key={v.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => formDialog.openEdit(v)}
                >
                  <TableCell className="font-medium">{v.id}</TableCell>
                  <TableCell className="font-medium">{v.name}</TableCell>
                  <TableCell className="text-muted-foreground">{v.description}</TableCell>
                  <TableCell>{v.capacity.toLocaleString()}</TableCell>
                  <TableCell>{v.length}</TableCell>
                  <TableCell>{v.beam}</TableCell>
                  <TableCell>{v.draft}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {v.maxNumberOfBays}×{v.maxNumberOfRows}×{v.maxNumberOfTiers}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <VesselTypeFormDialog
        open={formDialog.open}
        onOpenChange={formDialog.setOpen}
        vesselType={formDialog.selectedEntity}
      />
    </div>
  );
}
