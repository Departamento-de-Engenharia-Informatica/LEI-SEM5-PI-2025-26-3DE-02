import { Card, CardContent } from '@/presentation/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/presentation/components/ui/alert';
import { Badge } from '@/presentation/components/ui/badge';
import { CheckCircle2, AlertTriangle, Cpu, Zap, Target } from 'lucide-react';
import { SchedulingAlgorithm } from '@/domain/scheduling/entities/ScheduleTask';
import { useTranslation } from 'react-i18next';

interface SchedulingStatusFeedbackProps {
  status: string;
  message: string;
  taskCount: number;
  algorithm?: SchedulingAlgorithm;
}

export function SchedulingStatusFeedback({ status, message, taskCount, algorithm = 'current' }: SchedulingStatusFeedbackProps) {
  const { t } = useTranslation();
  const isSuccess = status.toLowerCase() === 'ok' || status.toLowerCase() === 'success';
  const isWarning = status.toLowerCase() === 'warning';

  const getAlgorithmInfo = () => {
    switch (algorithm) {
      case 'optimal':
        return {
          icon: Target,
          label: t('scheduling.algorithm.optimal'),
          color: 'bg-purple-100 text-purple-800 border-purple-300',
        };
      case 'heuristic':
        return {
          icon: Target,
          label: t('scheduling.algorithm.heuristic'),
          color: 'bg-blue-100 text-blue-800 border-blue-300',
        };
      case 'current':
        return {
          icon: Cpu,
          label: t('scheduling.algorithm.current'),
          color: 'bg-green-100 text-green-800 border-green-300',
        };
      default:
        return {
          icon: Cpu,
          label: t('scheduling.algorithm.default'),
          color: 'bg-gray-100 text-gray-800 border-gray-300',
        };
    }
  };

  const algorithmInfo = getAlgorithmInfo();
  const AlgorithmIcon = algorithmInfo.icon;

  return (
    <Card>
      <CardContent className="pt-6">
        <Alert variant={isSuccess ? 'default' : isWarning ? 'default' : 'destructive'}>
          {isSuccess ? (
            <CheckCircle2 className="h-5 w-5 text-green-600" />
          ) : (
            <AlertTriangle className="h-5 w-5" />
          )}
          <AlertTitle className="text-lg font-semibold flex items-center gap-2">
            {isSuccess ? t('scheduling.status.success') : t('scheduling.status.statusLabel')}
            <Badge variant="outline" className={`ml-2 ${algorithmInfo.color}`}>
              <AlgorithmIcon className="w-3 h-3 mr-1" />
              {algorithmInfo.label}
            </Badge>
          </AlertTitle>
          <AlertDescription className="text-base space-y-2">
            <p>{message}</p>
            {isSuccess && (
              <p className="text-sm text-muted-foreground">
                {t('scheduling.status.tasksGenerated', { count: taskCount })}
              </p>
            )}
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}

