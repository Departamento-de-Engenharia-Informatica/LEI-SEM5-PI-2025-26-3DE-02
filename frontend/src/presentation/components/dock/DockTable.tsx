import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { Dock } from '@/domain/dock/entities/Dock';
import { useQuery } from '@tanstack/react-query';
import { vesselTypeContainer } from '@/infrastructure/vessel-type/di/vesselTypeContainer';
import { useTranslation } from 'react-i18next';

interface DockTableProps {
  docks: Dock[];
  onRowClick: (dock: Dock) => void;
}

export function DockTable({ docks, onRowClick }: DockTableProps) {
  const { t } = useTranslation();
  const { data: vesselTypes = [] } = useQuery({
    queryKey: ['vesselTypes'],
    queryFn: () => vesselTypeContainer.getAllVesselTypesUseCase().execute(),
  });

  const getVesselTypeNames = (ids: number[] | undefined): string => {
    if (!ids || ids.length === 0) return 'N/A';
    return ids
      .map((id) => {
        const vt = vesselTypes.find((v) => v.id === id);
        return vt?.name || `ID: ${id}`;
      })
      .join(' • ');
  };

  if (docks.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <DockTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground">
                {t('dock.noRecords')}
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
        <DockTableHeader />
        <TableBody>
          {docks.map((dock) => (
            <DockTableRow
              key={dock.id}
              dock={dock}
              getVesselTypeNames={getVesselTypeNames}
              onClick={() => onRowClick(dock)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function DockTableHeader() {
  const { t } = useTranslation();
  
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{t('dock.table.name')}</TableHead>
        <TableHead>{t('dock.table.location')}</TableHead>
        <TableHead>{t('dock.table.length')}</TableHead>
        <TableHead>{t('dock.table.depth')}</TableHead>
        <TableHead>{t('dock.table.maxDraft')}</TableHead>
        <TableHead>{t('dock.table.numberOfSTSCranes')}</TableHead>
        <TableHead>{t('dock.table.allowedVesselTypes')}</TableHead>
      </TableRow>
    </TableHeader>
  );
}

interface DockTableRowProps {
  dock: Dock;
  getVesselTypeNames: (ids: number[] | undefined) => string;
  onClick: () => void;
}

function DockTableRow({ dock, getVesselTypeNames, onClick }: DockTableRowProps) {
  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={onClick}
    >
      <TableCell className="font-medium">{dock.name}</TableCell>
      <TableCell>
        <div className="text-sm">
          <div>
            {dock.terminal}, {dock.berth}
          </div>
          <div className="text-muted-foreground text-xs">
            ({dock.x},{dock.y},{dock.z})
          </div>
        </div>
      </TableCell>
      <TableCell>{dock.length}</TableCell>
      <TableCell>{dock.depth}</TableCell>
      <TableCell>{dock.maxDraft}</TableCell>
      <TableCell>{dock.numberOfSTSCranes}</TableCell>
      <TableCell>
        <div className="text-xs text-muted-foreground">
          {getVesselTypeNames(dock.allowedVesselTypeIds)}
        </div>
      </TableCell>
    </TableRow>
  );
}

