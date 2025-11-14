import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { Qualification } from '@/modules/qualification';

interface QualificationTableProps {
  qualifications: Qualification[];
  onRowClick: (qualification: Qualification) => void;
}

export function QualificationTable({ qualifications, onRowClick }: QualificationTableProps) {
  const timeOptions: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };

  if (qualifications.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <QualificationTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={4} className="text-center text-muted-foreground">
                No qualifications found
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
        <QualificationTableHeader />
        <TableBody>
          {qualifications.map((qualification) => (
            <QualificationTableRow
              key={qualification.id}
              qualification={qualification}
              onClick={() => onRowClick(qualification)}
              timeOptions={timeOptions}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function QualificationTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Name</TableHead>
        <TableHead>Code</TableHead>
        <TableHead>Created At</TableHead>
        <TableHead>Updated At</TableHead>
      </TableRow>
    </TableHeader>
  );
}

interface QualificationTableRowProps {
  qualification: Qualification;
  onClick: () => void;
  timeOptions: Intl.DateTimeFormatOptions;
}

function QualificationTableRow({ qualification, onClick, timeOptions }: QualificationTableRowProps) {
  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={onClick}
    >
      <TableCell className="font-medium">{qualification.name}</TableCell>
      <TableCell className="font-medium">{qualification.code}</TableCell>
      <TableCell>
        {new Date(qualification.createdAt).toLocaleString('pt-PT', timeOptions)}
      </TableCell>
      <TableCell>
        {new Date(qualification.updatedAt).toLocaleString('pt-PT', timeOptions)}
      </TableCell>
    </TableRow>
  );
}

