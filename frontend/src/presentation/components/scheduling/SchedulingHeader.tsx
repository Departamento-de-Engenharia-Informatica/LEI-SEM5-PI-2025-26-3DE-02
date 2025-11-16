import { Calendar } from 'lucide-react';
import { Button } from '@/presentation/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription } from '@/presentation/components/ui/card';

interface SchedulingHeaderProps {
  onCalculate: () => void;
  isLoading: boolean;
}

export function SchedulingHeader({ onCalculate, isLoading }: SchedulingHeaderProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Calendar className="w-6 h-6 text-primary" />
          </div>
          <div>
            <CardTitle className="text-2xl font-bold">Daily Scheduling</CardTitle>
            <CardDescription className="text-base">
              Calculate and view the optimal daily schedule for vessel operations
            </CardDescription>
          </div>
        </div>
        <Button onClick={onCalculate} disabled={isLoading} size="default" className="gap-2 bg-blue-600 text-white hover:bg-primary/90">
          {isLoading ? 'Calculating...' : 'Calculate Schedule'}
        </Button>
      </CardHeader>
    </Card>
  );
}

