import { Qualification, qualificationService } from '@/services/qualificationService';
import { useEntityList } from '@/hooks/useEntityList';
import { EntityListHeader } from '@/components/shared/EntityListHeader';
import { useFormDialog } from '@/hooks/useFormDialog';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { NotebookIcon } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { QualificationFormDialog } from '@/components/forms/QualificationForm';

export default function Qualifications() {
  const {
    filteredData: qualifications,
    isLoading,
    isError,
    searchQuery,
    setSearchQuery,
  } = useEntityList({
    queryKey: 'qualifications',
    queryFn: qualificationService.getAll,
    searchFields: ['code', 'name'],
  });

  const formDialog = useFormDialog<Qualification>();

  const timeOptions: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading qualifications..." />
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
        title="Qualification Management"
        description="Monitor and manage all qualification operations"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={formDialog.openCreate}
        addButtonText="Register Qualification"
        searchPlaceholder="Search by code or name..."
        icon={NotebookIcon}
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Id</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead>Updated At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {qualifications.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  No qualifications found
                </TableCell>
              </TableRow>
            ) : (
              qualifications.map((v) => (
                <TableRow
                  key={v.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => formDialog.openEdit(v)}
                >
                  <TableCell className="font-medium">{v.id}</TableCell>
                  <TableCell className="font-medium">{v.name}</TableCell>
                  <TableCell className="font-medium">{v.code}</TableCell>
                  <TableCell>
                    {new Date(v.createdAt).toLocaleString('pt-PT', timeOptions)}
                  </TableCell>
                  <TableCell>
                    {new Date(v.updatedAt).toLocaleString('pt-PT', timeOptions)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <QualificationFormDialog
        open={formDialog.open}
        onOpenChange={formDialog.setOpen}
        qualification={formDialog.selectedEntity}
      />
    </div>
  );
}