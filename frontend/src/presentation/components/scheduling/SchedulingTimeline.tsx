import { Card } from '@/presentation/components/ui/card';
import { ScheduleTask } from '@/domain/scheduling/entities/ScheduleTask';

interface SchedulingTimelineProps {
  tasks: ScheduleTask[];
}

export function SchedulingTimeline({ tasks }: SchedulingTimelineProps) {
  const timeToPosition = (dateTime: Date, isEndTime: boolean = false) => {
    const hours = dateTime.getHours();
    const minutes = dateTime.getMinutes();

    if (isEndTime && hours === 0 && minutes === 0) {
      return 100;
    }

    return ((hours + minutes / 60) / 24) * 100;
  };

  const formatTime = (dateTime: Date) => {
    return dateTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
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
      <h3 className="text-base font-semibold mb-4 text-foreground">Timeline View</h3>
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
              {task.vesselId} - Dock: {task.dock} | Crane: {task.crane}
            </div>
            <div className="relative h-10 bg-secondary rounded-lg">
              <div
                className={`absolute h-full ${getBarColor(index)} rounded-lg opacity-80 hover:opacity-100 transition-opacity cursor-pointer flex items-center px-2`}
                style={{
                  left: `${timeToPosition(task.start, false)}%`,
                  width: `${timeToPosition(task.end, true) - timeToPosition(task.start, false)}%`,
                }}
                title={`${task.vesselId} at ${task.dock}\nCrane: ${task.crane} | Storage: ${task.storageArea}\n${formatTime(task.start)} - ${formatTime(task.end)}\nDuration: ${Math.round((new Date(task.end).getTime() - new Date(task.start).getTime()) / 60000)} minutes`}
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
            No schedules to display. Generate a schedule to see the timeline.
          </div>
        )}
      </div>
    </Card>
  );
}