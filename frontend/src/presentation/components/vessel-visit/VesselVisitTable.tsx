import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/presentation/components/ui/table';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { VesselVisit, VesselVisitStatus } from '@/domain/vessel-visit/entities/VesselVisit';
import { format } from 'date-fns';
import { Users, Package, Send, CheckCircle } from 'lucide-react';
import { displayImo } from '@/presentation/utils/format';
import { useQuery } from '@tanstack/react-query';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

interface VesselVisitTableProps {
  vesselVisits: VesselVisit[];
  onRowClick: (vesselVisit: VesselVisit) => void;
  onManageCrew?: (vesselVisit: VesselVisit) => void;
  onManageManifests?: (vesselVisit: VesselVisit) => void;
  onSubmit?: (vesselVisit: VesselVisit) => void;
  onReview?: (vesselVisit: VesselVisit) => void;
  userRole?: string;
}

const statusColors: Record<VesselVisitStatus, string> = {
  [VesselVisitStatus.InProgress]: 'bg-blue-500',
  [VesselVisitStatus.Submitted]: 'bg-yellow-500',
  [VesselVisitStatus.Approved]: 'bg-green-500',
  [VesselVisitStatus.Rejected]: 'bg-red-500',
};

export function VesselVisitTable({
  vesselVisits,
  onRowClick,
  onManageCrew,
  onManageManifests,
  onSubmit,
  onReview,
  userRole,
}: VesselVisitTableProps) {
  const { t } = useTranslation();
  const dockMap = useDockMap();
  if (vesselVisits.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <VesselVisitTableHeader showActions={!!userRole} />
          <TableBody>
            <TableRow>
              <TableCell colSpan={8} className="text-center text-muted-foreground">
                {t('vesselVisit.noRecords')}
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
        <VesselVisitTableHeader showActions={!!userRole} />
        <TableBody>
          {vesselVisits.map((vesselVisit) => (
            <VesselVisitTableRow
              key={vesselVisit.id}
              vesselVisit={vesselVisit}
              onClick={() => onRowClick(vesselVisit)}
              onManageCrew={onManageCrew}
              onManageManifests={onManageManifests}
              onSubmit={onSubmit}
              onReview={onReview}
              userRole={userRole}
              dockMap={dockMap}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// Hook inside the component to fetch docks and build a map id->name
function useDockMap() {
  const { data: docks = [] } = useQuery({
    queryKey: ['docks'],
    queryFn: () => dockContainer.getAllDocksUseCase().execute(),
  });

  return useMemo(() => {
    const map: Record<number, string> = {};
    docks.forEach((d: any) => {
      if (d?.id !== undefined) map[d.id] = d.name || `Dock ${d.id}`;
    });
    return map;
  }, [docks]);
}

function VesselVisitTableHeader({ showActions }: { showActions: boolean }) {
  const { t } = useTranslation();
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{t('vesselVisit.table.imo')}</TableHead>
        <TableHead>{t('vesselVisit.table.eta')}</TableHead>
        <TableHead>{t('vesselVisit.table.etd')}</TableHead>
        <TableHead>{t('vesselVisit.table.status')}</TableHead>
        <TableHead>{t('vesselVisit.fields.assignedDock')}</TableHead>
        <TableHead>{t('vesselVisit.fields.crewMembers')}</TableHead>
        <TableHead>{t('vesselVisit.fields.manifests')}</TableHead>
        {showActions && <TableHead>{t('vesselVisit.table.actions')}</TableHead>}
      </TableRow>
    </TableHeader>
  );
}

interface VesselVisitRowProps {
  vesselVisit: VesselVisit;
  onClick: () => void;
  onManageCrew?: (vesselVisit: VesselVisit) => void;
  onManageManifests?: (vesselVisit: VesselVisit) => void;
  onSubmit?: (vesselVisit: VesselVisit) => void;
  onReview?: (vesselVisit: VesselVisit) => void;
  userRole?: string;
  dockMap?: Record<number, string>;
}

function VesselVisitTableRow({
  vesselVisit,
  onClick,
  onManageCrew,
  onManageManifests,
  onSubmit,
  onReview,
  userRole,
  dockMap,
}: VesselVisitRowProps) {
  const { t } = useTranslation();
  const canManage = userRole === 'ShippingAgent' || userRole === 'Administrator';
  const canReview = userRole === 'PortAuthorityOfficer' || userRole === 'Administrator';
  const isInProgress = vesselVisit.status === VesselVisitStatus.InProgress;
  const isSubmitted = vesselVisit.status === VesselVisitStatus.Submitted;

  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={onClick}
    >
      <TableCell className="font-medium">
        {displayImo(vesselVisit.imoNumber)}
      </TableCell>
      <TableCell>{format(new Date(vesselVisit.estimatedArrival), 'MMM dd, yyyy HH:mm')}</TableCell>
      <TableCell>
        {format(new Date(vesselVisit.estimatedDeparture), 'MMM dd, yyyy HH:mm')}
      </TableCell>
      <TableCell>
        <Badge className={statusColors[vesselVisit.status]}>{t(`vesselVisit.status.${vesselVisit.status}`)}</Badge>
      </TableCell>
      <TableCell>
        {vesselVisit.assignedDockId ? (dockMap?.[vesselVisit.assignedDockId] || `Dock ${vesselVisit.assignedDockId}`) : '-'}
      </TableCell>
      <TableCell>
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onManageCrew?.(vesselVisit);
          }}
          className="gap-1"
        >
          <Users className="h-3 w-3" />
          <Badge variant="secondary" className="ml-1">
            {vesselVisit.crewMembers?.length || 0}
          </Badge>
        </Button>
      </TableCell>
      <TableCell>
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onManageManifests?.(vesselVisit);
          }}
          className="gap-1"
        >
          <Package className="h-3 w-3" />
          <Badge variant="secondary" className="ml-1">
            {vesselVisit.cargoManifests?.length || 0}
          </Badge>
        </Button>
      </TableCell>
      {userRole && (
        <TableCell>
          <div className="flex gap-1">
            {canManage && (isInProgress) && (
              <>
                <Button
                  variant="default"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSubmit?.(vesselVisit);
                  }}
                  title={t('vesselVisit.actions.submit')}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </>
            )}
            {canReview && isSubmitted && (
              <Button
                variant="default"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onReview?.(vesselVisit);
                }}
                title={t('vesselVisit.actions.review')}
                className="bg-purple-600 hover:bg-purple-700"
              >
                <CheckCircle className="h-4 w-4 mr-1" />
                {t('vesselVisit.actions.review')}
              </Button>
            )}
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}
