import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { StaffMember } from '@/modules/staff-member';
import { Button } from '@/presentation/components/ui/button';
import { Badge } from '@/presentation/components/ui/badge';

interface StaffMemberTableProps {
  staffMembers: StaffMember[];
  onRowClick: (staffMember: StaffMember) => void;
  onToggleStatus: (staffMember: StaffMember) => void;
  isToggling: boolean;
}

// Map day numbers to names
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

export function StaffMemberTable({
  staffMembers,
  onRowClick,
  onToggleStatus,
  isToggling
}: StaffMemberTableProps) {
  if (staffMembers.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <StaffMemberTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={9} className="text-center text-muted-foreground">
                No staff members found
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <StaffMemberTableHeader />
        <TableBody>
          {staffMembers.map((staffMember) => (
            <StaffMemberTableRow
              key={staffMember.id}
              staffMember={staffMember}
              onClick={() => onRowClick(staffMember)}
              onToggleStatus={onToggleStatus}
              isToggling={isToggling}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function StaffMemberTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>ID</TableHead>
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
  );
}

interface StaffMemberTableRowProps {
  staffMember: StaffMember;
  onClick: () => void;
  onToggleStatus: (staffMember: StaffMember) => void;
  isToggling: boolean;
}

function StaffMemberTableRow({
  staffMember,
  onClick,
  onToggleStatus,
  isToggling
}: StaffMemberTableRowProps) {
  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={onClick}
    >
      <TableCell className="font-medium">{staffMember.id}</TableCell>
      <TableCell className="font-medium">{staffMember.shortName}</TableCell>
      <TableCell>{staffMember.email}</TableCell>
      <TableCell>{staffMember.phone}</TableCell>
      <TableCell>
        <div className="text-xs text-muted-foreground">
          {staffMember.qualifications && staffMember.qualifications.length > 0
            ? staffMember.qualifications.join(' • ')
            : 'N/A'}
        </div>
      </TableCell>
      <TableCell>
        <div className="text-xs text-muted-foreground">
          {formatDaysOfWeek(staffMember.daysOfWeek)}
        </div>
      </TableCell>
      <TableCell>
        <div className="text-xs text-muted-foreground">
          {`${staffMember.startHour} - ${staffMember.endHour}`}
        </div>
      </TableCell>
      <TableCell>
        {staffMember.status ? (
          <Badge
            variant="outline"
            className={
              staffMember.status === 'AVAILABLE'
                ? 'bg-green-100 text-green-800 border-green-500'
                : 'bg-red-100 text-red-800 border-red-500'
            }
          >
            {staffMember.status}
          </Badge>
        ) : (
          <Badge variant="secondary">N/A</Badge>
        )}
      </TableCell>
      <TableCell>
        <Button
          className="gap-2 px-2 py-1 text-base font-semibold bg-blue-200 text-blue-900 hover:bg-blue-300 rounded-lg"
          variant={staffMember.status === 'AVAILABLE' ? 'destructive' : 'default'}
          size="sm"
          disabled={isToggling}
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(staffMember);
          }}
        >
          {staffMember.status === 'AVAILABLE' ? 'Deactivate' : 'Activate'}
        </Button>
      </TableCell>
    </TableRow>
  );
}

