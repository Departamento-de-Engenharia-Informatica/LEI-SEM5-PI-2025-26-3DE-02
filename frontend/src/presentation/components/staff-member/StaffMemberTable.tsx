import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { StaffMember } from '@/modules/staff-member';
import { Button } from '@/presentation/components/ui/button';
import { Badge } from '@/presentation/components/ui/badge';
import { useTranslation } from 'react-i18next';

interface StaffMemberTableProps {
  staffMembers: StaffMember[];
  onRowClick: (staffMember: StaffMember) => void;
  onToggleStatus: (staffMember: StaffMember) => void;
  isToggling: boolean;
}

function formatDaysOfWeek(days: number[], t: any): string {
  if (!days || days.length === 0) return t('common.na');
  const dayNumberToName: Record<number, string> = {
    0: t('staffMember.days.sunday'),
    1: t('staffMember.days.monday'),
    2: t('staffMember.days.tuesday'),
    3: t('staffMember.days.wednesday'),
    4: t('staffMember.days.thursday'),
    5: t('staffMember.days.friday'),
    6: t('staffMember.days.saturday'),
  };
  return days.map(d => dayNumberToName[d] || d).join(' • ');
}

export function StaffMemberTable({
  staffMembers,
  onRowClick,
  onToggleStatus,
  isToggling
}: StaffMemberTableProps) {
  const { t } = useTranslation();
  if (staffMembers.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <StaffMemberTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={9} className="text-center text-muted-foreground">
                {t('staffMember.noRecords')}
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
  const { t } = useTranslation();
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{t('staffMember.table.id')}</TableHead>
        <TableHead>{t('staffMember.table.shortName')}</TableHead>
        <TableHead>{t('staffMember.table.email')}</TableHead>
        <TableHead>{t('staffMember.table.phone')}</TableHead>
        <TableHead>{t('staffMember.table.qualifications')}</TableHead>
        <TableHead>{t('staffMember.table.daysOfWeek')}</TableHead>
        <TableHead>{t('staffMember.table.workingHours')}</TableHead>
        <TableHead>{t('staffMember.table.status')}</TableHead>
        <TableHead>{t('staffMember.table.actions')}</TableHead>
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
  const { t } = useTranslation();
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
            : t('common.na')}
        </div>
      </TableCell>
      <TableCell>
        <div className="text-xs text-muted-foreground">
          {formatDaysOfWeek(staffMember.daysOfWeek, t)}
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
            {staffMember.status === 'AVAILABLE' ? t('staffMember.status.available') : t('staffMember.status.unavailable')}
          </Badge>
        ) : (
          <Badge variant="secondary">{t('common.na')}</Badge>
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
          {staffMember.status === 'AVAILABLE' ? t('staffMember.actions.deactivate') : t('staffMember.actions.activate')}
        </Button>
      </TableCell>
    </TableRow>
  );
}

