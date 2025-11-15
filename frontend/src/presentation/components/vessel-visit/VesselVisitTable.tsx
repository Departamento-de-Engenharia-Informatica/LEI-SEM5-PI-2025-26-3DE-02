import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/presentation/components/ui/table';
import { Badge } from '@/presentation/components/ui/badge';
import { VesselVisit, VesselVisitStatus } from '@/domain/vessel-visit/entities/VesselVisit';
import { format } from 'date-fns';

interface VesselVisitTableProps {
  vesselVisits: VesselVisit[];
  onRowClick: (vesselVisit: VesselVisit) => void;
}

const statusColors: Record<VesselVisitStatus, string> = {
  [VesselVisitStatus.InProgress]: 'bg-blue-500',
  [VesselVisitStatus.Submitted]: 'bg-yellow-500',
  [VesselVisitStatus.Approved]: 'bg-green-500',
  [VesselVisitStatus.Rejected]: 'bg-red-500',
};

export function VesselVisitTable({ vesselVisits, onRowClick }: VesselVisitTableProps) {
  if (vesselVisits.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <VesselVisitTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground">
                No vessel types found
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
        <VesselVisitTableHeader />
        <TableBody>
          {vesselVisits.map((vesselVisit) => (
            <VesselVisitTableRow
              key={vesselVisit.id}
              vesselVisit={vesselVisit}
              onClick={() => onRowClick(vesselVisit)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function VesselVisitTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>IMO Number</TableHead>
        <TableHead>Estimated Arrival</TableHead>
        <TableHead>Estimated Departure</TableHead>
        <TableHead>Status</TableHead>
        <TableHead>Assigned Dock</TableHead>
        <TableHead>Crew Members</TableHead>
        <TableHead>Manifests</TableHead>
      </TableRow>
    </TableHeader>
  );
}

interface VesselVisitRowProps {
  vesselVisit: VesselVisit;
  onClick: () => void;
}
function VesselVisitTableRow({ vesselVisit, onClick }: VesselVisitRowProps) {
  return (
    <TableRow className="cursor-pointer hover:bg-muted/50" onClick={onClick}>
      <TableCell className="font-medium">{vesselVisit.imoNumber}</TableCell>
      <TableCell>{format(new Date(vesselVisit.estimatedArrival), 'MMM dd, yyyy HH:mm')}</TableCell>
      <TableCell>
        {format(new Date(vesselVisit.estimatedDeparture), 'MMM dd, yyyy HH:mm')}
      </TableCell>
      <TableCell>
        <Badge className={statusColors[vesselVisit.status]}>{vesselVisit.status}</Badge>
      </TableCell>
      <TableCell>
        {vesselVisit.assignedDockId ? `Dock ${vesselVisit.assignedDockId}` : '-'}
      </TableCell>
      <TableCell>{vesselVisit.crewMembers?.length || 0}</TableCell>
      <TableCell>{vesselVisit.cargoManifests?.length || 0}</TableCell>
    </TableRow>
  );
}
