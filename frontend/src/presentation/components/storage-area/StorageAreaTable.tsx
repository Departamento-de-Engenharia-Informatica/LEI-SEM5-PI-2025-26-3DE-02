import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { StorageArea } from '@/domain/storage-area/entities/StorageArea';
import { useQuery } from '@tanstack/react-query';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { Badge } from '@/presentation/components/ui/badge';

interface StorageAreaTableProps {
  storageAreas: StorageArea[];
  onRowClick: (storageArea: StorageArea) => void;
}

export function StorageAreaTable({ storageAreas, onRowClick }: StorageAreaTableProps) {
  const { data: docks = [] } = useQuery({
    queryKey: ['docks'],
    queryFn: () => dockContainer.getAllDocksUseCase().execute(),
  });

  const getDockNames = (dockIds: number[] | undefined): string => {
    if (!dockIds || dockIds.length === 0) return 'N/A';
    return dockIds
      .map((id) => {
        const dock = docks.find((d) => d.id === id);
        return dock?.name || `ID: ${id}`;
      })
      .join(', ');
  };

  if (storageAreas.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <StorageAreaTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground">
                No storage areas found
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
        <StorageAreaTableHeader />
        <TableBody>
          {storageAreas.map((storageArea) => (
            <StorageAreaTableRow
              key={storageArea.id}
              storageArea={storageArea}
              getDockNames={getDockNames}
              onClick={() => onRowClick(storageArea)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function StorageAreaTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Type</TableHead>
        <TableHead>Location</TableHead>
        <TableHead>Max Capacity (TEU)</TableHead>
        <TableHead>Current Occupancy (TEU)</TableHead>
        <TableHead>Occupancy Rate</TableHead>
        <TableHead>Serves All Docks</TableHead>
        <TableHead>Associated Docks</TableHead>
      </TableRow>
    </TableHeader>
  );
}

interface StorageAreaTableRowProps {
  storageArea: StorageArea;
  getDockNames: (dockIds: number[] | undefined) => string;
  onClick: () => void;
}

function StorageAreaTableRow({ storageArea, getDockNames, onClick }: StorageAreaTableRowProps) {
  const occupancyRate = storageArea.maxCapacityTEU > 0
    ? ((storageArea.currentOccupancyTEU / storageArea.maxCapacityTEU) * 100).toFixed(1)
    : '0.0';

  const occupancyColor = parseFloat(occupancyRate) > 80
    ? 'text-red-600'
    : parseFloat(occupancyRate) > 60
    ? 'text-yellow-600'
    : 'text-green-600';

  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={onClick}
    >
      <TableCell>
        <Badge variant={storageArea.type === 'Yard' ? 'default' : 'secondary'}>
          {storageArea.type}
        </Badge>
      </TableCell>
      <TableCell className="font-medium">{storageArea.location}</TableCell>
      <TableCell>{storageArea.maxCapacityTEU}</TableCell>
      <TableCell>{storageArea.currentOccupancyTEU}</TableCell>
      <TableCell className={occupancyColor}>
        {occupancyRate}%
      </TableCell>
      <TableCell>
        <Badge variant={storageArea.servesAllDocks ? 'default' : 'outline'}>
          {storageArea.servesAllDocks ? 'Yes' : 'No'}
        </Badge>
      </TableCell>
      <TableCell>
        <div className="text-xs text-muted-foreground">
          {storageArea.servesAllDocks ? 'All Docks' : getDockNames(storageArea.associatedDocks)}
        </div>
      </TableCell>
    </TableRow>
  );
}
