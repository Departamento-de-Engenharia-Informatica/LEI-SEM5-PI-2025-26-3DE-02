import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/presentation/components/ui/card';
import { Badge } from '@/presentation/components/ui/badge';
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
import { Ship, Clock, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { displayImo } from '@/presentation/utils/format';
import { useTranslation } from 'react-i18next';

interface VveTimelineViewProps {
    vves: VesselVisitExecution[];
}

const statusColors: Record<VveStatus, string> = {
    [VveStatus.InProgress]: 'border-blue-500 bg-blue-50',
    [VveStatus.Completed]: 'border-green-500 bg-green-50',
    [VveStatus.Cancelled]: 'border-gray-500 bg-gray-50',
};

const statusBadgeColors: Record<VveStatus, string> = {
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
 * Format delay with description
 */
function formatDelay(minutes: number | null, type: 'arrival' | 'departure', t: any): string {
    if (minutes === null) return '-';
    if (minutes === 0) return t('vve.metrics.onTime');
    if (minutes > 0) {
        return type === 'arrival'
            ? t('vve.metrics.arrivedLateBy', { time: formatDuration(minutes) })
            : t('vve.metrics.departedLateBy', { time: formatDuration(minutes) });
    }
    return type === 'arrival'
        ? t('vve.metrics.arrivedEarlyBy', { time: formatDuration(Math.abs(minutes)) })
        : t('vve.metrics.departedEarlyBy', { time: formatDuration(Math.abs(minutes)) });
}

export function VveTimelineView({ vves }: VveTimelineViewProps) {
    const { t } = useTranslation();

    // Group VVEs by date
    const groupedByDate = useMemo(() => {
        const groups: Record<string, VesselVisitExecution[]> = {};
        vves.forEach(vve => {
            const dateKey = format(new Date(vve.actualArrivalTime), 'yyyy-MM-dd');
            if (!groups[dateKey]) {
                groups[dateKey] = [];
            }
            groups[dateKey].push(vve);
        });
        // Sort groups by date descending
        return Object.entries(groups)
            .sort(([a], [b]) => b.localeCompare(a))
            .map(([date, items]) => ({
                date,
                displayDate: format(new Date(date), 'EEEE, MMMM d, yyyy'),
                items: items.sort((a, b) =>
                    new Date(a.actualArrivalTime).getTime() - new Date(b.actualArrivalTime).getTime()
                )
            }));
    }, [vves]);

    if (vves.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Ship className="h-12 w-12 mb-4 opacity-50" />
                <p>{t('vve.noRecords')}</p>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {groupedByDate.map(({ date, displayDate, items }) => (
                <div key={date} className="space-y-4">
                    {/* Date Header */}
                    <div className="sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10 py-2">
                        <h3 className="text-lg font-semibold text-muted-foreground border-b pb-2">
                            {displayDate}
                        </h3>
                    </div>

                    {/* Timeline Items */}
                    <div className="relative">
                        {/* Vertical Line */}
                        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />

                        <div className="space-y-4">
                            {items.map((vve, index) => (
                                <VveTimelineItem
                                    key={vve.id}
                                    vve={vve}
                                    isFirst={index === 0}
                                    isLast={index === items.length - 1}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

interface VveTimelineItemProps {
    vve: VesselVisitExecution;
    isFirst: boolean;
    isLast: boolean;
}

function VveTimelineItem({ vve, isFirst, isLast }: VveTimelineItemProps) {
    const { t } = useTranslation();

    const getDelayIcon = (minutes: number | null) => {
        if (minutes === null) return <Minus className="h-4 w-4 text-gray-400" />;
        if (minutes > 0) return <TrendingUp className="h-4 w-4 text-red-500" />;
        if (minutes < 0) return <TrendingDown className="h-4 w-4 text-green-500" />;
        return <Minus className="h-4 w-4 text-gray-400" />;
    };

    return (
        <div className="relative pl-14">
            {/* Timeline Dot */}
            <div className="absolute left-4 w-5 h-5 rounded-full border-2 border-primary bg-background flex items-center justify-center">
                <Ship className="h-3 w-3 text-primary" />
            </div>

            {/* Content Card */}
            <Card className={`border-l-4 ${statusColors[vve.status]}`}>
                <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                        <div className="space-y-1">
                            <CardTitle className="text-base flex items-center gap-2">
                                <span className="font-mono">{vve.id}</span>
                                <span className="text-muted-foreground">•</span>
                                <span>{displayImo(vve.vesselIdentifier)}</span>
                            </CardTitle>
                            <p className="text-sm text-muted-foreground">
                                VVN-{vve.vvnId}
                            </p>
                        </div>
                        <Badge className={statusBadgeColors[vve.status]}>
                            {t(`vve.status.${vve.status}`)}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="pt-0">
                    {/* Times */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        {/* Arrival Time */}
                        <div>
                            <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">
                                {t('vve.fields.actualArrivalTime')}
                            </p>
                            <p className="font-medium">
                                {format(new Date(vve.actualArrivalTime), 'HH:mm')}
                            </p>
                            {vve.estimatedArrival && (
                                <p className="text-xs text-muted-foreground">
                                    Est: {format(new Date(vve.estimatedArrival), 'HH:mm')}
                                </p>
                            )}
                        </div>

                        {/* Departure Time */}
                        <div>
                            <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">
                                {t('vve.fields.actualDepartureTime')}
                            </p>
                            <p className="font-medium">
                                {vve.actualDepartureTime
                                    ? format(new Date(vve.actualDepartureTime), 'HH:mm')
                                    : <span className="text-muted-foreground">-</span>
                                }
                            </p>
                            {vve.estimatedDeparture && (
                                <p className="text-xs text-muted-foreground">
                                    Est: {format(new Date(vve.estimatedDeparture), 'HH:mm')}
                                </p>
                            )}
                        </div>

                        {/* Turnaround Time */}
                        <div>
                            <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">
                                {t('vve.metrics.turnaround')}
                            </p>
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className="flex items-center gap-1 font-medium">
                                            <Clock className="h-4 w-4 text-muted-foreground" />
                                            <span>{formatDuration(vve.metrics?.turnaroundTimeMinutes)}</span>
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        {t('vve.metrics.turnaroundTooltip')}
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        </div>

                        {/* Dock */}
                        {vve.assignedDockId && (
                            <div>
                                <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">
                                    {t('vve.fields.dock')}
                                </p>
                                <p className="font-medium">Dock {vve.assignedDockId}</p>
                            </div>
                        )}
                    </div>

                    {/* Delays */}
                    <div className="mt-4 pt-4 border-t flex flex-wrap gap-4">
                        {/* Arrival Delay */}
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center gap-2 text-sm">
                                        {getDelayIcon(vve.metrics?.arrivalDelayMinutes)}
                                        <span className={
                                            vve.metrics?.arrivalDelayMinutes === null ? 'text-muted-foreground' :
                                            vve.metrics.arrivalDelayMinutes > 0 ? 'text-red-600' :
                                            vve.metrics.arrivalDelayMinutes < 0 ? 'text-green-600' : 'text-muted-foreground'
                                        }>
                                            {t('vve.metrics.arrival')}: {formatDuration(vve.metrics?.arrivalDelayMinutes)}
                                        </span>
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    {formatDelay(vve.metrics?.arrivalDelayMinutes ?? null, 'arrival', t)}
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

                        {/* Departure Delay */}
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center gap-2 text-sm">
                                        {getDelayIcon(vve.metrics?.departureDelayMinutes)}
                                        <span className={
                                            vve.metrics?.departureDelayMinutes === null ? 'text-muted-foreground' :
                                            vve.metrics.departureDelayMinutes > 0 ? 'text-red-600' :
                                            vve.metrics.departureDelayMinutes < 0 ? 'text-green-600' : 'text-muted-foreground'
                                        }>
                                            {t('vve.metrics.departure')}: {formatDuration(vve.metrics?.departureDelayMinutes)}
                                        </span>
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    {formatDelay(vve.metrics?.departureDelayMinutes ?? null, 'departure', t)}
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>

                    {/* Notes */}
                    {vve.notes && (
                        <div className="mt-4 pt-4 border-t">
                            <p className="text-sm text-muted-foreground">{vve.notes}</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

