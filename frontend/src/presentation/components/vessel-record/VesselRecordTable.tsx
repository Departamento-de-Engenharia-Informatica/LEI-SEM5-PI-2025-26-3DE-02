import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { VesselRecord } from '@/modules/vessel-record';

interface VesselRecordTableProps {
  vesselRecords: VesselRecord[];
  onRowClick: (vesselRecord: VesselRecord) => void;
}

export function VesselRecordTable({ vesselRecords, onRowClick }: VesselRecordTableProps) {
  if (vesselRecords.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <VesselRecordTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={8} className="text-center text-muted-foreground">
                No vessel records found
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
        <VesselRecordTableHeader />
        <TableBody>
          {vesselRecords.map((vesselRecord) => (
            <VesselRecordTableRow
              key={vesselRecord.imoNumber}
              vesselRecord={vesselRecord}
              onClick={() => onRowClick(vesselRecord)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function VesselRecordTableHeader() {
  return (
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
  );
}

interface VesselRecordTableRowProps {
  vesselRecord: VesselRecord;
  onClick: () => void;
}

function VesselRecordTableRow({ vesselRecord, onClick }: VesselRecordTableRowProps) {
  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={onClick}
    >
      <TableCell className="font-medium">{vesselRecord.imoNumber}</TableCell>
      <TableCell className="font-medium">{vesselRecord.name}</TableCell>
      <TableCell className="text-muted-foreground">{vesselRecord.vesselOwner}</TableCell>
      <TableCell className="text-muted-foreground">{vesselRecord.vesselOperator}</TableCell>
      <TableCell>{vesselRecord.length}</TableCell>
      <TableCell>{vesselRecord.beam}</TableCell>
      <TableCell>{vesselRecord.draft}</TableCell>
      <TableCell className="text-muted-foreground">
        {vesselRecord.vesselType ? vesselRecord.vesselType.name : 'N/A'}
      </TableCell>
    </TableRow>
  );
}

