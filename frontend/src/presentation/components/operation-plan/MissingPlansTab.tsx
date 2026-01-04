import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/presentation/components/ui/card';
import { Button } from '@/presentation/components/ui/button';
import { Input } from '@/presentation/components/ui/input';
import { Badge } from '@/presentation/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/presentation/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/presentation/components/ui/table';
import {
    AlertTriangle,
    Calendar,
    RefreshCw,
    Ship,
    Clock,
    Anchor,
    CheckCircle,
    XCircle,
    Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { useMissingPlansTab } from '@/presentation/hooks/operation-plan/useMissingPlans';
import { VvnWithoutPlan, SchedulingAlgorithm } from '@/domain/operation-plan/entities/OperationPlan';
import { RegenerationConfirmDialog } from './RegenerationConfirmDialog';

/**
 * Missing Plans Tab Component
 * US 4.1.5 - Display VVNs without an associated Operation Plan
 */
export function MissingPlansTab() {
    const { t } = useTranslation();
    const {
        selectedDate,
        setSelectedDate,
        selectedAlgorithm,
        setSelectedAlgorithm,
        missingPlans,
        totalVvns,
        vvnsWithPlan,
        vvnsWithoutPlan,
        isLoadingMissingPlans,
        missingPlansError,
        existingPlanCount,
        isLoadingPlanCount,
        checkResult,
        isChecking,
        isRegenerating,
        regenerationResult,
        regenerationError,
        isRegenerationSuccess,
        checkRegeneration,
        confirmRegeneration,
        cancelRegeneration,
        resetRegeneration,
        refresh,
    } = useMissingPlansTab();

    const [showConfirmDialog, setShowConfirmDialog] = useState(false);

    const handleRegenerateClick = async () => {
        await checkRegeneration();
        setShowConfirmDialog(true);
    };

    const handleConfirmRegeneration = async () => {
        await confirmRegeneration();
        setShowConfirmDialog(false);
    };

    const handleCancelRegeneration = () => {
        cancelRegeneration();
        setShowConfirmDialog(false);
    };

    const algorithmOptions: { value: SchedulingAlgorithm; label: string }[] = [
        { value: 'auto', label: t('operationPlan.missingPlans.algorithms.auto', 'Auto (Best)') },
        { value: 'heuristic', label: t('operationPlan.missingPlans.algorithms.heuristic', 'Heuristic (Fast)') },
        { value: 'genetic', label: t('operationPlan.missingPlans.algorithms.genetic', 'Genetic (Optimal)') },
        { value: 'optimal', label: t('operationPlan.missingPlans.algorithms.optimal', 'Optimal (Exhaustive)') },
    ];

    return (
        <div className="space-y-6">
            {/* Controls Card */}
            <Card className="shadow-enterprise">
                <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                        {t('operationPlan.missingPlans.title', 'Missing Plans')}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                        {t('operationPlan.missingPlans.description', 'VVNs without an associated Operation Plan')}
                    </p>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        {/* Date Selector */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                <Calendar className="h-3 w-3 inline mr-1" />
                                {t('operationPlan.missingPlans.selectDate', 'Select Date')}
                            </label>
                            <Input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                            />
                        </div>

                        {/* Algorithm Selector */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                <Zap className="h-3 w-3 inline mr-1" />
                                {t('operationPlan.missingPlans.selectAlgorithm', 'Select Algorithm')}
                            </label>
                            <Select
                                value={selectedAlgorithm}
                                onValueChange={(value) => setSelectedAlgorithm(value as SchedulingAlgorithm)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-background z-[100]">
                                    {algorithmOptions.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={refresh}
                                disabled={isLoadingMissingPlans}
                            >
                                <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingMissingPlans ? 'animate-spin' : ''}`} />
                                {t('common.refresh', 'Refresh')}
                            </Button>
                            <Button
                                onClick={handleRegenerateClick}
                                disabled={isLoadingMissingPlans || isChecking || isRegenerating || vvnsWithoutPlan === 0}
                                className="bg-amber-600 hover:bg-amber-700"
                            >
                                {isChecking || isRegenerating ? (
                                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                ) : (
                                    <Zap className="h-4 w-4 mr-2" />
                                )}
                                {t('operationPlan.missingPlans.regenerate', 'Regenerate Plans')}
                            </Button>
                        </div>
                    </div>

                    {/* Statistics */}
                    <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                        <div className="text-center">
                            <div className="text-2xl font-bold text-muted-foreground">{totalVvns}</div>
                            <div className="text-xs text-muted-foreground">
                                {t('operationPlan.missingPlans.stats.totalVvns', 'Total VVNs')}
                            </div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold text-green-600">{vvnsWithPlan}</div>
                            <div className="text-xs text-muted-foreground">
                                {t('operationPlan.missingPlans.stats.withPlan', 'With Plan')}
                            </div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold text-amber-600">{vvnsWithoutPlan}</div>
                            <div className="text-xs text-muted-foreground">
                                {t('operationPlan.missingPlans.stats.withoutPlan', 'Missing Plan')}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Success Message */}
            {isRegenerationSuccess && regenerationResult && (
                <Card className={regenerationResult.warning
                    ? "border-amber-500 bg-amber-50 dark:bg-amber-950"
                    : "border-green-500 bg-green-50 dark:bg-green-950"
                }>
                    <CardContent className="pt-6">
                        <div className="flex items-start gap-3">
                            {regenerationResult.warning ? (
                                <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                            ) : (
                                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                            )}
                            <div>
                                <h4 className={`font-medium ${regenerationResult.warning 
                                    ? 'text-amber-800 dark:text-amber-200' 
                                    : 'text-green-800 dark:text-green-200'
                                }`}>
                                    {regenerationResult.warning
                                        ? t('operationPlan.regeneration.partialSuccess', 'Deleted {{deleted}} plan(s), but could not generate new ones', {
                                            deleted: regenerationResult.overwrittenPlanCount,
                                        })
                                        : t('operationPlan.regeneration.success', 'Successfully regenerated {{count}} plan(s)', {
                                            count: regenerationResult.newPlanCount,
                                        })
                                    }
                                </h4>

                                {/* Warning message if present */}
                                {regenerationResult.warning && (
                                    <p className="text-sm text-amber-700 dark:text-amber-300 mt-2">
                                        {regenerationResult.warning}
                                    </p>
                                )}

                                <div className={`text-sm mt-2 space-y-1 ${regenerationResult.warning 
                                    ? 'text-amber-700 dark:text-amber-300' 
                                    : 'text-green-700 dark:text-green-300'
                                }`}>
                                    <p>
                                        <strong>{t('operationPlan.regeneration.metadata.algorithm', 'Algorithm Used')}:</strong>{' '}
                                        {regenerationResult.algorithm}
                                    </p>
                                    <p>
                                        <strong>{t('operationPlan.regeneration.metadata.regeneratedBy', 'Regenerated By')}:</strong>{' '}
                                        {regenerationResult.regeneratedByName}
                                    </p>
                                    <p>
                                        <strong>{t('operationPlan.regeneration.metadata.regeneratedAt', 'Regenerated At')}:</strong>{' '}
                                        {format(new Date(regenerationResult.regeneratedAt), 'PPpp')}
                                    </p>
                                    <p>
                                        <strong>{t('operationPlan.regeneration.metadata.overwrittenCount', 'Plans Deleted')}:</strong>{' '}
                                        {regenerationResult.overwrittenPlanCount}
                                    </p>
                                    {!regenerationResult.warning && (
                                        <p>
                                            <strong>{t('operationPlan.regeneration.metadata.newPlanCount', 'New Plans Created')}:</strong>{' '}
                                            {regenerationResult.newPlanCount}
                                        </p>
                                    )}
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="mt-3"
                                    onClick={resetRegeneration}
                                >
                                    {t('common.dismiss', 'Dismiss')}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Error Message */}
            {(missingPlansError || regenerationError) && (
                <Card className="border-red-500 bg-red-50 dark:bg-red-950">
                    <CardContent className="pt-6">
                        <div className="flex items-start gap-3">
                            <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                            <div>
                                <h4 className="font-medium text-red-800 dark:text-red-200">
                                    {t('common.error', 'Error')}
                                </h4>
                                <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                                    {(() => {
                                        const error = (regenerationError as any) || (missingPlansError as any);
                                        const message = error?.response?.data?.message
                                            || error?.response?.data?.error
                                            || error?.message
                                            || 'Unknown error';
                                        return message;
                                    })()}
                                </p>
                                {regenerationError && (
                                    <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                                        {t('operationPlan.regeneration.hint', 'Tip: Make sure the Scheduling service (Prolog) is running on port 5182.')}
                                    </p>
                                )}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="mt-3"
                                    onClick={() => {
                                        if (regenerationError) {
                                            resetRegeneration();
                                        }
                                    }}
                                >
                                    {t('common.dismiss', 'Dismiss')}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Missing Plans Table */}
            <Card className="shadow-enterprise">
                <CardContent className="pt-6">
                    {isLoadingMissingPlans ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : vvnsWithoutPlan === 0 ? (
                        <div className="text-center py-12">
                            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-green-700 dark:text-green-400">
                                {t('operationPlan.missingPlans.noMissing', 'All VVNs have Operation Plans')}
                            </h3>
                            <p className="text-sm text-muted-foreground mt-2">
                                {t('operationPlan.missingPlans.allCovered',
                                    'All {{count}} approved VVN(s) for this date have associated operation plans.',
                                    { count: totalVvns }
                                )}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="text-sm text-muted-foreground mb-4">
                                {t('operationPlan.missingPlans.found', 'Found {{count}} VVN(s) without Operation Plan', {
                                    count: vvnsWithoutPlan,
                                })}
                            </div>
                            <MissingPlansTable vvns={missingPlans} />
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Confirmation Dialog */}
            <RegenerationConfirmDialog
                open={showConfirmDialog}
                onOpenChange={setShowConfirmDialog}
                targetDate={selectedDate}
                algorithm={selectedAlgorithm}
                existingPlanCount={checkResult?.existingPlanCount ?? existingPlanCount}
                message={checkResult?.message}
                isLoading={isRegenerating}
                onConfirm={handleConfirmRegeneration}
                onCancel={handleCancelRegeneration}
            />
        </div>
    );
}

/**
 * Table component for displaying VVNs without plans
 */
function MissingPlansTable({ vvns }: { vvns: VvnWithoutPlan[] }) {
    const { t } = useTranslation();

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('operationPlan.missingPlans.table.vvnId', 'VVN ID')}</TableHead>
                        <TableHead>{t('operationPlan.missingPlans.table.vessel', 'Vessel (IMO)')}</TableHead>
                        <TableHead>{t('operationPlan.missingPlans.table.arrival', 'Est. Arrival')}</TableHead>
                        <TableHead>{t('operationPlan.missingPlans.table.departure', 'Est. Departure')}</TableHead>
                        <TableHead>{t('operationPlan.missingPlans.table.dock', 'Assigned Dock')}</TableHead>
                        <TableHead>{t('operationPlan.missingPlans.table.status', 'Status')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {vvns.map((vvn) => (
                        <TableRow key={vvn.id}>
                            <TableCell className="font-medium">#{vvn.id}</TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                    <Ship className="h-4 w-4 text-muted-foreground" />
                                    {vvn.imoNumber}
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                    {format(new Date(vvn.estimatedArrival), 'MMM d, HH:mm')}
                                </div>
                            </TableCell>
                            <TableCell>
                                {format(new Date(vvn.estimatedDeparture), 'MMM d, HH:mm')}
                            </TableCell>
                            <TableCell>
                                {vvn.assignedDockId ? (
                                    <div className="flex items-center gap-2">
                                        <Anchor className="h-4 w-4 text-muted-foreground" />
                                        Dock {vvn.assignedDockId}
                                    </div>
                                ) : (
                                    <span className="text-muted-foreground">-</span>
                                )}
                            </TableCell>
                            <TableCell>
                                <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                    {vvn.status}
                                </Badge>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

export default MissingPlansTab;

