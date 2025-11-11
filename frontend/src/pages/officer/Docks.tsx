import { Dock, dockService } from '@/services/dockService';
import { useEntityList } from '@/hooks/useEntityList';
import { useFormDialog } from '@/hooks/useFormDialog';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Ship } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DockFormDialog } from '@/components/forms/DockForm';
import { EntityListHeader } from '@/components/shared/EntityListHeader';

export default function Docks() {
  const {
    filteredData: docks,
    isLoading,
    isError,
    searchQuery,
    setSearchQuery,
  } = useEntityList({
    queryKey: 'docks',
    queryFn: dockService.getAll,
    searchFields: ['name', 'terminal', 'berth'],
  });

  const formDialog = useFormDialog<Dock>();

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading docks..." />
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
        title="Dock Management"
        description="Monitor and manage all docks operations"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={formDialog.openCreate}
        addButtonText="Register Dock"
        searchPlaceholder="Search by name, terminal, or berth..."
        icon={Ship}
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Id</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Length (m)</TableHead>
              <TableHead>Depth (m)</TableHead>
              <TableHead>Max Draft (m)</TableHead>
              <TableHead>Number of STS Cranes</TableHead>
              <TableHead>Allowed Vessel Types</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {docks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground">
                  No docks found
                </TableCell>
              </TableRow>
            ) : (
              docks.map((d) => (
                <TableRow
                  key={d.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => formDialog.openEdit(d)}
                >
                  <TableCell className="font-medium">{d.id}</TableCell>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div>{d.terminal}, {d.berth}</div>
                      <div className="text-muted-foreground text-xs">({d.x},{d.y},{d.z})</div>
                    </div>
                  </TableCell>
                  <TableCell>{d.length}</TableCell>
                  <TableCell>{d.depth}</TableCell>
                  <TableCell>{d.maxDraft}</TableCell>
                  <TableCell>{d.numberOfSTSCranes}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {d.allowedVesselTypesIds && d.allowedVesselTypesIds.length > 0
                      ? d.allowedVesselTypesIds.join(', ')
                      : '-'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <DockFormDialog
        open={formDialog.open}
        onOpenChange={formDialog.setOpen}
        dock={formDialog.selectedEntity}
      />
    </div>
  );
}