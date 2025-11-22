import { Card } from '@/presentation/components/ui/card';
import { ScheduleTask } from '@/domain/scheduling/entities/ScheduleTask';
import { useQuery } from '@tanstack/react-query';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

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
  const asNumber = Number(String(dockKey).replace(/^DOCK-/, ''));
  if (!Number.isNaN(asNumber) && dockMap && dockMap[asNumber]) return dockMap[asNumber];
  return String(dockKey);
}

interface SchedulingTimelineProps {
  tasks: ScheduleTask[];
}

export function SchedulingTimeline({ tasks }: SchedulingTimelineProps) {
  const { t, i18n } = useTranslation();
  const dockMap = useDockMap();
  const timeToPosition = (dateTime: Date, isEndTime: boolean = false) => {
    const hours = dateTime.getHours();
    const minutes = dateTime.getMinutes();

    if (isEndTime && hours === 0 && minutes === 0) {
      return 100;
    }

    return ((hours + minutes / 60) / 24) * 100;
  };

  const formatTime = (dateTime: Date) => {
    const locale = i18n?.language || undefined;
    return dateTime.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  };

  const getBarColor = (index: number) => {
    const colors = [
      'bg-primary',
      'bg-blue-500',
      'bg-green-500',
      'bg-yellow-500',
      'bg-purple-500',
      'bg-pink-500',
      'bg-indigo-500',
      'bg-orange-500',
    ];
    return colors[index % colors.length];
  };

  const sortedTasks = [...tasks].sort((a, b) => a.start.getTime() - b.start.getTime());

  return (
    <Card className="p-4">
      <h3 className="text-base font-semibold mb-4 text-foreground">{t('scheduling.tabs.timeline')}</h3>
      <div className="space-y-3">
        <div className="relative h-6 border-b border-border">
          <div className="absolute inset-0 flex justify-between text-xs text-muted-foreground">
            {Array.from({ length: 7 }, (_, i) => i * 4).map((hour) => (
              <div key={hour} className="flex flex-col items-center">
                <span>{hour.toString().padStart(2, '0')}:00</span>
              </div>
            ))}
          </div>
        </div>

        {sortedTasks.map((task, index) => (
          <div key={`${task.vesselId}-${task.crane}-${index}`} className="relative">
            <div className="text-xs font-medium mb-1 text-foreground">
              {task.vesselId} - {t('scheduling.timeline.dockLabel')}: {renderDockName(task.dock, dockMap)} | {t('scheduling.timeline.craneLabel')}: {task.crane}
            </div>
            <div className="relative h-10 bg-secondary rounded-lg">
              <div
                className={`absolute h-full ${getBarColor(index)} rounded-lg opacity-80 hover:opacity-100 transition-opacity cursor-pointer flex items-center px-2`}
                style={{
                  left: `${timeToPosition(task.start, false)}%`,
                  width: `${timeToPosition(task.end, true) - timeToPosition(task.start, false)}%`,
                }}
                title={
                  t('scheduling.timeline.tooltip', {
                    vessel: task.vesselId,
                    dock: renderDockName(task.dock, dockMap),
                    crane: task.crane,
                    storage: task.storageArea,
                    start: formatTime(task.start),
                    end: formatTime(task.end),
                    minutes: Math.round((new Date(task.end).getTime() - new Date(task.start).getTime()) / 60000),
                  })
                }
              >
                <div className="text-[10px] text-white font-medium truncate">
                  {formatTime(task.start)} - {formatTime(task.end)}
                </div>
              </div>
            </div>
          </div>
        ))}

        {sortedTasks.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            {t('scheduling.timeline.noSchedules')}
          </div>
        )}
      </div>
    </Card>
  );
}