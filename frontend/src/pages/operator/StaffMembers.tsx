import { useEntityList } from '@/hooks/useEntityList';
import { StaffMember, staffMemberService } from '@/services/staffMemberService';
import { useFormDialog } from '@/hooks/useFormDialog';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useToggleStatus } from '@/hooks/useToggleStatusMutation';
import { EntityListHeader } from '@/components/shared/EntityListHeader';
import { UserCog } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StaffMemberFormDialog } from '@/components/forms/StaffMemberForm';

// Map day numbers to Portuguese names
const dayNumberToName: Record<number, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

function formatDaysOfWeek(days: number[]): string {
  if (!days || days.length === 0) return 'N/A';
  return days.map(d => dayNumberToName[d] || d).join(' • ');
}

export default function StaffMembers() {
  const {
    filteredData: staffMembers,
    isLoading,
    isError,
    searchQuery,
    setSearchQuery,
  } = useEntityList({
    queryKey: 'staffMembers',
    queryFn: staffMemberService.getAll,
    searchFields: ['id', 'shortName', 'status', 'qualifications'],
  });

  const formDialog = useFormDialog<StaffMember>();

  const toggleStatus = useToggleStatus({
    queryKey: 'staffMembers',
    entityName: 'Staff Member',
    toggleFn: ({ id, status }) =>
      status === 'AVAILABLE'
        ? staffMemberService.deactivateStaffMember(id)
        : staffMemberService.activateStaffMember(id),
  });

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading staff members..." />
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
        title="Staff Member Management"
        description="Monitor and manage all staff members operations"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={formDialog.openCreate}
        addButtonText="Register Staff Member"
        searchPlaceholder="Search by id, name, status and qualifications..."
        icon={UserCog}
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Id</TableHead>
              <TableHead>Short Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Qualifications</TableHead>
              <TableHead>Days of Week</TableHead>
              <TableHead>Working Hours</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staffMembers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  No staff members found
                </TableCell>
              </TableRow>
            ) : (
              staffMembers.map((r) => (
                <TableRow
                  key={r.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => formDialog.openEdit(r)}
                >
                  <TableCell className="font-medium">{r.id}</TableCell>
                  <TableCell className="font-medium">{r.shortName}</TableCell>
                  <TableCell>{r.email}</TableCell>
                  <TableCell>{r.phone}</TableCell>
                  <TableCell>
                    <div className="text-xs text-muted-foreground">
                      {r.qualifications.length > 0 ? r.qualifications.join(' • ') : 'N/A'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-muted-foreground">
                      {formatDaysOfWeek(r.daysOfWeek)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-muted-foreground">
                      {`${r.startHour} - ${r.endHour}`}
                    </div>
                  </TableCell>
                  <TableCell>
                    {r.status ? (
                      <Badge
                        variant="outline"
                        className={
                          r.status === 'AVAILABLE'
                            ? 'bg-green-100 text-green-800 border-green-500'
                            : 'bg-red-100 text-red-800 border-red-500'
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
                      variant={r.status === 'AVAILABLE' ? 'destructive' : 'default'}
                      size="sm"
                      disabled={toggleStatus.isPending}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleStatus.mutate({ id: r.id, status: r.status });
                      }}
                    >
                      {r.status === 'AVAILABLE' ? 'Deactivate' : 'Activate'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <StaffMemberFormDialog
        open={formDialog.open}
        onOpenChange={formDialog.setOpen}
        staffMember={formDialog.selectedEntity}
      />
    </div>
  );
}
