import { Ship } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from '@/components/ui/table';
import { VesselRecordFormDialog } from '@/components/forms/VesselRecordForm';
import { VesselRecord, vesselRecordService } from '@/services/vesselRecordService';
import { useEntityList } from '@/hooks/useEntityList';
import { useFormDialog } from '@/hooks/useFormDialog';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { EntityListHeader } from '@/components/shared/EntityListHeader';

export default function Vessels() {
  const {
    filteredData: vesselRecords,
    isLoading,
    isError,
    searchQuery,
    setSearchQuery,
  } = useEntityList({
    queryKey: 'vesselRecords',
    queryFn: vesselRecordService.getAll,
    searchFields: ['name', 'vesselOperator', 'imoNumber', 'vesselOwner'],
  });

  const formDialog = useFormDialog<VesselRecord>();

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading vessel records..." />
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
        title="Vessel Record Management"
        description="Monitor and manage all vessel records operations"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={formDialog.openCreate}
        addButtonText="Register Vessel"
        searchPlaceholder="Search by IMO number, name, or operator..."
        icon={Ship}
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>IMO Number</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Vessel Owner</TableHead>
              <TableHead>Vessel Operator</TableHead>
              <TableHead>Length (m)</TableHead>
              <TableHead>Beam (m)</TableHead>
              <TableHead>Draft (m)</TableHead>
              <TableHead>Vessel Type</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vesselRecords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  No vessel records found
                </TableCell>
              </TableRow>
            ) : (
              vesselRecords.map((v) => (
                <TableRow
                  key={v.imoNumber}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => formDialog.openEdit(v)}
                >
                  <TableCell className="font-medium">{v.imoNumber}</TableCell>
                  <TableCell className="font-medium">{v.name}</TableCell>
                  <TableCell className="text-muted-foreground">{v.vesselOwner}</TableCell>
                  <TableCell className="text-muted-foreground">{v.vesselOperator}</TableCell>
                  <TableCell>{v.length}</TableCell>
                  <TableCell>{v.beam}</TableCell>
                  <TableCell>{v.draft}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {v.vesselType ? v.vesselType.name : 'N/A'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <VesselRecordFormDialog
        open={formDialog.open}
        onOpenChange={formDialog.setOpen}
        vesselRecord={formDialog.selectedEntity}
      />
    </div>
  );
}
