import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { Card, CardHeader, CardTitle, CardContent } from '@/presentation/components/ui/card';
import { Badge } from '@/presentation/components/ui/badge';
import { ScheduleTask } from '@/domain/scheduling/entities/ScheduleTask';
import { useQuery } from '@tanstack/react-query';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

// Build a dock id -> name map. Keys include numeric id and string key 'DOCK-<id>' for compatibility
function useDockMap() {
  const { data: docks = [] } = useQuery({
    queryKey: ['docks'],
    queryFn: () => dockContainer.getAllDocksUseCase().execute(),
  });

  return useMemo(() => {
    const map: Record<string | number, string> = {};
    docks.forEach((d: any) => {
      if (d?.id !== undefined) {
        map[d.id] = d.name || `Dock ${d.id}`;
        map[`DOCK-${d.id}`] = d.name || `Dock ${d.id}`;
      }
    });
    return map;
  }, [docks]);
}

function renderDockName(dockKey: any, dockMap?: Record<string | number, string>) {
  if (!dockKey) return '-';
  if (dockMap && dockMap[dockKey]) return dockMap[dockKey];
  // try converting numeric string
  const asNumber = Number(String(dockKey).replace(/^DOCK-/, ''));
  if (!Number.isNaN(asNumber) && dockMap && dockMap[asNumber]) return dockMap[asNumber];
  return String(dockKey);
}

interface SchedulingResultTableProps {
  tasks: ScheduleTask[];
}

export function SchedulingResultTable({ tasks }: SchedulingResultTableProps) {
  const { t } = useTranslation();
  const dockMap = useDockMap();
  
  if (tasks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t('scheduling.table.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            {t('scheduling.table.noTasks')}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('scheduling.table.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('scheduling.table.vesselId')}</TableHead>
                <TableHead>{t('scheduling.table.startTime')}</TableHead>
                <TableHead>{t('scheduling.table.endTime')}</TableHead>
                <TableHead>{t('scheduling.table.duration')}</TableHead>
                <TableHead>{t('scheduling.table.dock')}</TableHead>
                <TableHead>{t('scheduling.table.crane')}</TableHead>
                <TableHead>{t('scheduling.table.storage')}</TableHead>
                <TableHead>{t('scheduling.table.staff')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task, index) => (
                <SchedulingResultTableRow key={index} task={task} dockMap={dockMap} />
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

interface SchedulingResultTableRowProps {
  task: ScheduleTask;
  dockMap?: Record<string, string>;
}

function SchedulingResultTableRow({ task, dockMap }: SchedulingResultTableRowProps) {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const calculateDuration = (start: Date, end: Date) => {
    const diff = end.getTime() - start.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  return (
    <TableRow>
      <TableCell className="font-medium">{task.vesselId}</TableCell>
      <TableCell>{formatTime(task.start)}</TableCell>
      <TableCell>{formatTime(task.end)}</TableCell>
      <TableCell className="text-muted-foreground">
        {calculateDuration(task.start, task.end)}
      </TableCell>
      <TableCell>
        <Badge variant="outline">{renderDockName(task.dock, dockMap)}</Badge>
      </TableCell>
      <TableCell>
        <Badge variant="outline">{task.crane}</Badge>
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="text-xs">{task.storageArea}</Badge>
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-1">
          {task.staff.map((staffMember, idx) => (
            <Badge key={idx} variant="secondary" className="text-xs">
              {staffMember}
            </Badge>
          ))}
        </div>
      </TableCell>
    </TableRow>
  );
}

