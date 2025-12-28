import { Card, CardContent } from '@/presentation/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/presentation/components/ui/alert';
import { Badge } from '@/presentation/components/ui/badge';
import { CheckCircle2, AlertTriangle, Cpu, Zap, Target, Sparkles } from 'lucide-react';
import { SchedulingAlgorithm } from '@/domain/scheduling/entities/ScheduleTask';
import { useTranslation } from 'react-i18next';

interface SchedulingStatusFeedbackProps {
  status: string;
  message: string;
  taskCount: number;
  algorithm?: SchedulingAlgorithm;
  /** The algorithm that was actually selected (only relevant when algorithm is 'auto') */
  selectedAlgorithm?: string;
  /** Explanation of why the algorithm was selected */
  selectionReason?: string;
}

export function SchedulingStatusFeedback({ 
  status, 
  message, 
  taskCount, 
  algorithm = 'auto',
  selectedAlgorithm,
  selectionReason 
}: SchedulingStatusFeedbackProps) {
  const { t } = useTranslation();
  const isSuccess = status.toLowerCase() === 'ok' || status.toLowerCase() === 'success';
  const isWarning = status.toLowerCase() === 'warning';

  // Determine which algorithm to display - if auto was used, show the selected one
  const displayAlgorithm = algorithm === 'auto' && selectedAlgorithm 
    ? selectedAlgorithm as SchedulingAlgorithm 
    : algorithm;

  const getAlgorithmInfo = (algo: string) => {
    switch (algo) {
      case 'optimal':
        return {
          icon: Target,
          label: t('scheduling.algorithm.optimal'),
          color: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/30 dark:text-purple-300',
        };
      case 'heuristic':
        return {
          icon: Zap,
          label: t('scheduling.algorithm.heuristic'),
          color: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300',
        };
      case 'genetic':
        return {
          icon: Cpu,
          label: t('scheduling.algorithm.genetic'),
          color: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900/30 dark:text-orange-300',
        };
      case 'auto':
        return {
          icon: Sparkles,
          label: t('scheduling.algorithm.auto'),
          color: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-300',
        };
      default:
        return {
          icon: Cpu,
          label: t('scheduling.algorithm.default'),
          color: 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-800 dark:text-gray-300',
        };
    }
  };

  const algorithmInfo = getAlgorithmInfo(displayAlgorithm);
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
          <AlertTitle className="text-lg font-semibold flex items-center gap-2 flex-wrap">
            {isSuccess ? t('scheduling.status.success') : t('scheduling.status.statusLabel')}
            {algorithm === 'auto' && selectedAlgorithm && (
              <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-300">
                <Sparkles className="w-3 h-3 mr-1" />
                {t('scheduling.algorithm.autoSelected')}
              </Badge>
            )}
            <Badge variant="outline" className={algorithmInfo.color}>
              <AlgorithmIcon className="w-3 h-3 mr-1" />
              {algorithmInfo.label}
            </Badge>
          </AlertTitle>
          <AlertDescription className="text-base space-y-2">
            <p>{message}</p>
            {algorithm === 'auto' && selectionReason && (
              <p className="text-sm text-muted-foreground italic">
                {t('scheduling.status.selectionReason')}: {selectionReason}
              </p>
            )}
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

