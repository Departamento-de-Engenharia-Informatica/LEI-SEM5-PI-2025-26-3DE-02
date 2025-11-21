import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { VesselRecord } from '@/modules/vessel-record';
import { useTranslation } from 'react-i18next';

interface VesselRecordTableProps {
  vesselRecords: VesselRecord[];
  onRowClick: (vesselRecord: VesselRecord) => void;
}

export function VesselRecordTable({ vesselRecords, onRowClick }: VesselRecordTableProps) {
  const { t } = useTranslation();
  if (vesselRecords.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <VesselRecordTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={8} className="text-center text-muted-foreground">
                {t('vesselRecord.noRecords')}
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
  const { t } = useTranslation();
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{t('vesselRecord.table.imo')}</TableHead>
        <TableHead>{t('vesselRecord.table.name')}</TableHead>
        <TableHead>{t('vesselRecord.table.owner')}</TableHead>
        <TableHead>{t('vesselRecord.table.operator')}</TableHead>
        <TableHead>{t('vesselRecord.table.length')}</TableHead>
        <TableHead>{t('vesselRecord.table.beam')}</TableHead>
        <TableHead>{t('vesselRecord.table.draft')}</TableHead>
        <TableHead>{t('vesselRecord.table.type')}</TableHead>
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
