import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { Representative } from '@/modules/representative';
import { Button } from '@/presentation/components/ui/button';
import { Badge } from '@/presentation/components/ui/badge';

interface RepresentativeTableProps {
  representatives: Representative[];
  onRowClick: (representative: Representative) => void;
  onToggleStatus: (representative: Representative) => void;
  isToggling: boolean;
}

export function RepresentativeTable({
  representatives,
  onRowClick,
  onToggleStatus,
  isToggling
}: RepresentativeTableProps) {
  if (representatives.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <RepresentativeTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={8} className="text-center text-muted-foreground">
                No representatives found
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
        <RepresentativeTableHeader />
        <TableBody>
          {representatives.map((representative) => (
            <RepresentativeTableRow
              key={representative.citizenId}
              representative={representative}
              onClick={() => onRowClick(representative)}
              onToggleStatus={onToggleStatus}
              isToggling={isToggling}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function RepresentativeTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Citizen ID</TableHead>
        <TableHead>Name</TableHead>
        <TableHead>Nationality</TableHead>
        <TableHead>Email</TableHead>
        <TableHead>Phone Number</TableHead>
        <TableHead>Organization</TableHead>
        <TableHead>Status</TableHead>
        <TableHead>Actions</TableHead>
      </TableRow>
    </TableHeader>
  );
}

interface RepresentativeTableRowProps {
  representative: Representative;
  onClick: () => void;
  onToggleStatus: (representative: Representative) => void;
  isToggling: boolean;
}

function RepresentativeTableRow({
  representative,
  onClick,
  onToggleStatus,
  isToggling
}: RepresentativeTableRowProps) {
  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={onClick}
    >
      <TableCell className="font-medium">{representative.citizenId}</TableCell>
      <TableCell className="font-medium">{representative.name}</TableCell>
      <TableCell>{representative.nationality}</TableCell>
      <TableCell className="text-muted-foreground">{representative.email}</TableCell>
      <TableCell>{representative.phoneNumber}</TableCell>
      <TableCell className="text-muted-foreground">
        {representative.shippingAgentOrganization?.id || 'N/A'}
      </TableCell>
      <TableCell>
        {representative.status ? (
          <Badge
            variant="outline"
            className={
              representative.status === "Active"
                ? 'bg-green-100 text-green-800 border-green-500'
                : 'bg-red-100 text-red-800 border-red-500'
            }
          >
            {representative.status}
          </Badge>
        ) : (
          <Badge variant="secondary">N/A</Badge>
        )}
      </TableCell>
      <TableCell>
        <Button
          className="gap-2 px-2 py-1 text-base font-semibold bg-blue-200 text-blue-900 hover:bg-blue-300 rounded-lg"
          variant={representative.status === 'Active' ? 'destructive' : 'default'}
          size="sm"
          disabled={isToggling}
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(representative);
          }}
        >
          {representative.status === 'Active' ? 'Deactivate' : 'Activate'}
        </Button>
      </TableCell>
    </TableRow>
  );
}


