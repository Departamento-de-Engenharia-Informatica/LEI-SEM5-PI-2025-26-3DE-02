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
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/presentation/components/ui/tooltip';
import {
    VesselVisitExecution,
    VveStatus,
} from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';
import { format } from 'date-fns';
import { Edit, Clock, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { displayImo } from '@/presentation/utils/format';
import { useTranslation } from 'react-i18next';

interface VveTableProps {
    vves: VesselVisitExecution[];
    onRowClick?: (vve: VesselVisitExecution) => void;
    onEdit?: (vve: VesselVisitExecution) => void;
}

const statusColors: Record<VveStatus, string> = {
    [VveStatus.InProgress]: 'bg-blue-500',
    [VveStatus.Completed]: 'bg-green-500',
    [VveStatus.Cancelled]: 'bg-gray-500',
};

/**
 * Format minutes to human-readable duration
 */
function formatDuration(minutes: number | null): string {
    if (minutes === null) return '-';
    const absMinutes = Math.abs(minutes);
    if (absMinutes < 60) return `${minutes}m`;
    const hours = Math.floor(absMinutes / 60);
    const mins = absMinutes % 60;
    const sign = minutes < 0 ? '-' : '';
    return mins > 0 ? `${sign}${hours}h ${mins}m` : `${sign}${hours}h`;
}

/**
 * Get delay indicator icon and color
 */
function getDelayIndicator(minutes: number | null) {
    if (minutes === null) return { icon: Minus, color: 'text-gray-400' };
    if (minutes > 0) return { icon: TrendingUp, color: 'text-red-500' }; // Late
    if (minutes < 0) return { icon: TrendingDown, color: 'text-green-500' }; // Early
    return { icon: Minus, color: 'text-gray-400' }; // On time
}

export function VesselVisitExecutionTable({
    vves,
    onRowClick,
    onEdit,
}: VveTableProps) {
    const { t } = useTranslation();

    if (vves.length === 0) {
        return (
            <div className="rounded-md border">
                <Table>
                    <VveTableHeader />
                    <TableBody>
                        <TableRow>
                            <TableCell colSpan={12} className="text-center text-muted-foreground">
                                {t('vve.noRecords')}
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </div>
        );
    }

    return (
        <div className="rounded-md border overflow-x-auto">
            <Table>
                <VveTableHeader />
                <TableBody>
                    {vves.map((vve) => (
                        <VveTableRow
                            key={vve.id}
                            vve={vve}
                            onClick={() => onRowClick?.(vve)}
                            onEdit={onEdit}
                        />
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

function VveTableHeader() {
    const { t } = useTranslation();
    return (
        <TableHeader>
            <TableRow>
                <TableHead>{t('vve.fields.id')}</TableHead>
                <TableHead>{t('vve.fields.vesselIdentifier')}</TableHead>
                <TableHead>{t('vve.fields.status')}</TableHead>
                <TableHead className="text-center">{t('vve.metrics.turnaround')}</TableHead>
                <TableHead className="text-center">{t('vve.metrics.waitingForBerthing')}</TableHead>
                <TableHead className="text-center">{t('vve.metrics.berthOccupancy')}</TableHead>
                <TableHead className="text-center">{t('vve.metrics.arrivalDelay')}</TableHead>
                <TableHead className="text-center">{t('vve.metrics.departureDelay')}</TableHead>
                <TableHead>{t('common.actions')}</TableHead>
            </TableRow>
        </TableHeader>
    );
}

interface VveRowProps {
    vve: VesselVisitExecution;
    onClick?: () => void;
    onEdit?: (vve: VesselVisitExecution) => void;
}

function VveTableRow({ vve, onClick, onEdit }: VveRowProps) {
    const { t } = useTranslation();
    const arrivalDelay = getDelayIndicator(vve.metrics?.arrivalDelayMinutes);
    const departureDelay = getDelayIndicator(vve.metrics?.departureDelayMinutes);

    return (
        <TableRow
            className="cursor-pointer hover:bg-muted/50"
            onClick={onClick}
        >
            <TableCell className="font-medium font-mono">{vve.id}</TableCell>
            <TableCell>{displayImo(vve.vesselIdentifier)}</TableCell>
            <TableCell>
                <Badge className={statusColors[vve.status]}>
                    {t(`vve.status.${vve.status}`)}
                </Badge>
            </TableCell>
            {/* Turnaround Time */}
            <TableCell className="text-center">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="flex items-center justify-center gap-1">
                                <Clock className="h-4 w-4 text-muted-foreground" />
                                <span>{formatDuration(vve.metrics?.turnaroundTimeMinutes)}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            {t('vve.metrics.turnaroundTooltip')}
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </TableCell>
            {/* Waiting for Berthing */}
            <TableCell className="text-center">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="flex items-center justify-center gap-1 text-muted-foreground">
                                <span>{formatDuration(vve.metrics?.waitingForBerthingMinutes)}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            {t('vve.metrics.waitingForBerthingTooltip')}
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </TableCell>
            {/* Berth Occupancy */}
            <TableCell className="text-center">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="flex items-center justify-center gap-1 text-muted-foreground">
                                <span>{formatDuration(vve.metrics?.berthOccupancyMinutes)}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            {t('vve.metrics.berthOccupancyTooltip')}
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </TableCell>
            {/* Arrival Delay */}
            <TableCell className="text-center">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className={`flex items-center justify-center gap-1 ${arrivalDelay.color}`}>
                                <arrivalDelay.icon className="h-4 w-4" />
                                <span>{formatDuration(vve.metrics?.arrivalDelayMinutes)}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            {vve.metrics?.arrivalDelayMinutes !== null && vve.metrics?.arrivalDelayMinutes > 0
                                ? t('vve.metrics.arrivedLate')
                                : vve.metrics?.arrivalDelayMinutes !== null && vve.metrics?.arrivalDelayMinutes < 0
                                ? t('vve.metrics.arrivedEarly')
                                : t('vve.metrics.onTime')
                            }
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </TableCell>
            {/* Departure Delay */}
            <TableCell className="text-center">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className={`flex items-center justify-center gap-1 ${departureDelay.color}`}>
                                <departureDelay.icon className="h-4 w-4" />
                                <span>{formatDuration(vve.metrics?.departureDelayMinutes)}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            {vve.metrics?.departureDelayMinutes !== null && vve.metrics?.departureDelayMinutes > 0
                                ? t('vve.metrics.departedLate')
                                : vve.metrics?.departureDelayMinutes !== null && vve.metrics?.departureDelayMinutes < 0
                                ? t('vve.metrics.departedEarly')
                                : t('vve.metrics.onTime')
                            }
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </TableCell>
            <TableCell>
                <div className="flex gap-1">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit?.(vve);
                        }}
                        title={t('common.edit')}
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                </div>
            </TableCell>
        </TableRow>
    );
}
