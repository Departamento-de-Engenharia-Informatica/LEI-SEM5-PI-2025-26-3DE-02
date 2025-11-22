import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { Resource, ResourceKind, ResourceStatus } from '@/modules/resource';
import { Button } from '@/presentation/components/ui/button';
import { Badge } from '@/presentation/components/ui/badge';
import { Box, Construction, Truck, MoreVertical } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/presentation/components/ui/dropdown-menu';
import { useTranslation } from 'react-i18next';

interface ResourceTableProps {
  resources: Resource[];
  onRowClick: (resource: Resource) => void;
  onStatusChange: (id: number, status: ResourceStatus, e: React.MouseEvent) => void;
  isChangingStatus: boolean;
}

const getResourceIcon = (kind: ResourceKind) => {
  switch (kind) {
    case "Crane_Fixed":
    case "Crane_Mobile":
      return <Construction className="h-4 w-4" />;
    case "Truck":
      return <Truck className="h-4 w-4" />;
    case "Other":
      return <Box className="h-4 w-4" />;
  }
};

const getResourceBadge = (kind: ResourceKind) => {
  const variants: Record<ResourceKind, "default" | "secondary" | "outline"> = {
    Crane_Fixed: "default",
    Crane_Mobile: "default",
    Truck: "secondary",
    Other: "outline",
  };
  const classNames: Record<ResourceKind, string> = {
    Crane_Fixed: "bg-blue-100 text-blue-800",
    Crane_Mobile: "bg-blue-100 text-blue-800",
    Truck: "bg-green-100 text-green-800",
    Other: "bg-gray-100 text-gray-800",
  };
  return (
    <Badge variant={variants[kind]} className={classNames[kind] + " gap-1"}>
      {getResourceIcon(kind)}
      {kind}
    </Badge>
  );
};

const getStatusBadge = (status: ResourceStatus) => {
  if (status === 'Active') {
    return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-500">{status}</Badge>;
  } else if (status === 'Inactive') {
    return <Badge variant="outline" className="bg-red-100 text-red-800 border-red-500">{status}</Badge>;
  } else if (status === 'UnderMaintenance') {
    return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-500">Under Maintenance</Badge>;
  } else {
    return <Badge variant="secondary">N/A</Badge>;
  }
};

export function ResourceTable({
  resources,
  onRowClick,
  onStatusChange,
  isChangingStatus
}: ResourceTableProps) {
  const { t } = useTranslation();
  if (resources.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <ResourceTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={9} className="text-center text-muted-foreground">
                {t('resource.noRecords')}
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
        <ResourceTableHeader />
        <TableBody>
          {resources.map((resource) => (
            <ResourceTableRow
              key={resource.id}
              resource={resource}
              onClick={() => onRowClick(resource)}
              onStatusChange={onStatusChange}
              isChangingStatus={isChangingStatus}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ResourceTableHeader() {
  const { t } = useTranslation();
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{t('resource.table.kind')}</TableHead>
        <TableHead>{t('resource.table.code')}</TableHead>
        <TableHead>{t('resource.table.description')}</TableHead>
        <TableHead>{t('resource.table.assignedArea')}</TableHead>
        <TableHead>{t('resource.table.setupTime')}</TableHead>
        <TableHead>{t('resource.table.qualifications')}</TableHead>
        <TableHead>{t('resource.table.operationalCapacity')}</TableHead>
        <TableHead>{t('resource.table.status')}</TableHead>
        <TableHead className="text-right">{t('resource.table.actions')}</TableHead>
      </TableRow>
    </TableHeader>
  );
}

interface ResourceTableRowProps {
  resource: Resource;
  onClick: () => void;
  onStatusChange: (id: number, status: ResourceStatus, e: React.MouseEvent) => void;
  isChangingStatus: boolean;
}

function ResourceTableRow({
  resource,
  onClick,
  onStatusChange,
  isChangingStatus
}: ResourceTableRowProps) {
  const { t } = useTranslation();
  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={onClick}
    >
      <TableCell className="font-medium">{getResourceBadge(resource.kind)}</TableCell>
      <TableCell className="font-medium">{resource.code}</TableCell>
      <TableCell>{resource.description}</TableCell>
      <TableCell>{resource.assignedArea || 'N/A'}</TableCell>
      <TableCell>{resource.setupTimeMinutes}</TableCell>
      <TableCell>
        <div className="text-xs text-muted-foreground">
          {resource.requiredQualificationCodes && resource.requiredQualificationCodes.length > 0
            ? resource.requiredQualificationCodes.join(' • ')
            : 'N/A'}
        </div>
      </TableCell>
      <TableCell>{resource.operationalCapacity || 'N/A'}</TableCell>
      <TableCell>{getStatusBadge(resource.status)}</TableCell>
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              className="h-8 w-8 p-0"
              disabled={isChangingStatus}
            >
              <span className="sr-only">{t('resource.actions.openMenu')}</span>
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()} className="bg-white">
            <DropdownMenuLabel>{t('resource.actions.changeStatus')}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={(e) => onStatusChange(resource.id, 'Active', e)}
              disabled={resource.status === 'Active'}
            >
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                {t('resource.statusLabels.Active')}
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={(e) => onStatusChange(resource.id, 'Inactive', e)}
              disabled={resource.status === 'Inactive'}
            >
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-red-500" />
                {t('resource.statusLabels.Inactive')}
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={(e) => onStatusChange(resource.id, 'UnderMaintenance', e)}
              disabled={resource.status === 'UnderMaintenance'}
            >
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-yellow-500" />
                {t('resource.statusLabels.UnderMaintenance')}
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}

