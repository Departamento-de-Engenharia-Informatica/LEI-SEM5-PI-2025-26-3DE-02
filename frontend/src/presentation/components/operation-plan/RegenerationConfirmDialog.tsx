import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/presentation/components/ui/dialog';
import { Button } from '@/presentation/components/ui/button';
import { AlertTriangle, RefreshCw, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';

interface RegenerationConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    targetDate: string;
    algorithm: string;
    existingPlanCount: number;
    message?: string;
    isLoading: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

/**
 * Confirmation dialog for regenerating operation plans
 * US 4.1.5 - Operators must be warned that regeneration will overwrite existing plans
 */
export function RegenerationConfirmDialog({
    open,
    onOpenChange,
    targetDate,
    algorithm,
    existingPlanCount,
    message,
    isLoading,
    onConfirm,
    onCancel,
}: RegenerationConfirmDialogProps) {
    const { t } = useTranslation();

    const formattedDate = targetDate ? format(new Date(targetDate), 'MMMM d, yyyy') : targetDate;

    const algorithmLabels: Record<string, string> = {
        auto: t('operationPlan.missingPlans.algorithms.auto', 'Auto (Best)'),
        heuristic: t('operationPlan.missingPlans.algorithms.heuristic', 'Heuristic (Fast)'),
        genetic: t('operationPlan.missingPlans.algorithms.genetic', 'Genetic (Optimal)'),
        optimal: t('operationPlan.missingPlans.algorithms.optimal', 'Optimal (Exhaustive)'),
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                        {t('operationPlan.regeneration.confirmTitle', 'Confirm Regeneration')}
                    </DialogTitle>
                    <DialogDescription asChild>
                        <div className="space-y-4">
                            {/* Warning message */}
                            {existingPlanCount > 0 && (
                                <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md p-3">
                                    <div className="flex items-start gap-2">
                                        <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
                                        <p className="text-sm text-amber-800 dark:text-amber-200">
                                            {t('operationPlan.regeneration.warning',
                                                '⚠️ All existing plans for this day will be overwritten'
                                            )}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Confirmation message */}
                            <p className="text-sm text-muted-foreground">
                                {message || t('operationPlan.regeneration.confirmMessage',
                                    'This will overwrite {{count}} existing plan(s) for {{date}} and generate new ones using the selected algorithm. This action cannot be undone.',
                                    { count: existingPlanCount, date: formattedDate }
                                )}
                            </p>

                            {/* Details */}
                            <div className="bg-muted/50 rounded-md p-3 space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        {t('operationPlan.regeneration.details.date', 'Date')}:
                                    </span>
                                    <span className="font-medium">{formattedDate}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        {t('operationPlan.regeneration.details.algorithm', 'Algorithm')}:
                                    </span>
                                    <span className="font-medium flex items-center gap-1">
                                        <Zap className="h-3 w-3" />
                                        {algorithmLabels[algorithm] || algorithm}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        {t('operationPlan.regeneration.details.existingPlans', 'Existing Plans to Overwrite')}:
                                    </span>
                                    <span className={`font-medium ${existingPlanCount > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                                        {existingPlanCount}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button variant="outline" onClick={onCancel} disabled={isLoading}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="bg-amber-600 hover:bg-amber-700"
                    >
                        {isLoading ? (
                            <>
                                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                {t('operationPlan.regeneration.regenerating', 'Regenerating...')}
                            </>
                        ) : (
                            <>
                                <Zap className="h-4 w-4 mr-2" />
                                {t('operationPlan.regeneration.confirmButton', 'Yes, Regenerate')}
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default RegenerationConfirmDialog;

