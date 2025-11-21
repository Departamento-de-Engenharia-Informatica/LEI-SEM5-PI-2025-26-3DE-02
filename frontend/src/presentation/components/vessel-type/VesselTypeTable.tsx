import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { VesselType } from 'modules/vessel-type';
import { useTranslation } from 'react-i18next';

interface VesselTypeTableProps {
  vesselTypes: VesselType[];
  onRowClick: (vesselType: VesselType) => void;
}

export function VesselTypeTable({ vesselTypes, onRowClick }: VesselTypeTableProps) {
  const { t } = useTranslation();
  if (vesselTypes.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <VesselTypeTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground">
                {t('vesselType.noRecords', 'No vessel types found')}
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
        <VesselTypeTableHeader />
        <TableBody>
          {vesselTypes.map((vesselType) => (
            <VesselTypeTableRow
              key={vesselType.id}
              vesselType={vesselType}
              onClick={() => onRowClick(vesselType)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function VesselTypeTableHeader() {
  const { t } = useTranslation();
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{t('vesselType.table.name')}</TableHead>
        <TableHead>{t('vesselType.table.description')}</TableHead>
        <TableHead>{t('vesselType.table.capacity')}</TableHead>
        <TableHead>{t('vesselType.table.length')}</TableHead>
        <TableHead>{t('vesselType.table.beam')}</TableHead>
        <TableHead>{t('vesselType.table.draft')}</TableHead>
        <TableHead>{t('vesselType.table.configuration')}</TableHead>
      </TableRow>
    </TableHeader>
  );
}

interface VesselTypeTableRowProps {
  vesselType: VesselType;
  onClick: () => void;
}

function VesselTypeTableRow({ vesselType, onClick }: VesselTypeTableRowProps) {
  const { t } = useTranslation();
  const configuration = `${vesselType.maxNumberOfBays}×${vesselType.maxNumberOfRows}×${vesselType.maxNumberOfTiers}`;

  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={onClick}
    >
      <TableCell className="font-medium">{vesselType.name}</TableCell>
      <TableCell className="text-muted-foreground">{vesselType.description}</TableCell>
      <TableCell>{vesselType.capacity.toLocaleString()}</TableCell>
      <TableCell>{vesselType.length}</TableCell>
      <TableCell>{vesselType.beam}</TableCell>
      <TableCell>{vesselType.draft}</TableCell>
      <TableCell className="text-muted-foreground">
        {configuration || t('common.na')}
      </TableCell>
    </TableRow>
  );
}
