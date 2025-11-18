import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { Card, CardHeader, CardTitle, CardContent } from '@/presentation/components/ui/card';
import { Badge } from '@/presentation/components/ui/badge';
import { ScheduleTask } from '@/domain/scheduling/entities/ScheduleTask';

interface SchedulingResultTableProps {
  tasks: ScheduleTask[];
}

export function SchedulingResultTable({ tasks }: SchedulingResultTableProps) {
  if (tasks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Schedule Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            No scheduled tasks found for this date
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Schedule Results - Summary Table</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vessel ID</TableHead>
                <TableHead>Start Time</TableHead>
                <TableHead>End Time</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Dock</TableHead>
                <TableHead>Crane</TableHead>
                <TableHead>Storage</TableHead>
                <TableHead>Staff</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task, index) => (
                <SchedulingResultTableRow key={index} task={task} />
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
}

function SchedulingResultTableRow({ task }: SchedulingResultTableRowProps) {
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
        <Badge variant="outline">{task.dock}</Badge>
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

