import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/presentation/components/ui/dialog';
import { Button } from '@/presentation/components/ui/button';
import { Input } from '@/presentation/components/ui/input';
import { Label } from '@/presentation/components/ui/label';
import { Textarea } from '@/presentation/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/presentation/components/ui/select';
import { Loader2, Ship, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { AvailableVvn, CreateVveData } from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';
import { useAvailableVvns, useCreateVve } from '@/presentation/hooks/vessel-visit-execution/useVesselVisitExecution';
import { displayImo } from '@/presentation/utils/format';

interface CreateVveDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function CreateVveFromVvnDialog({ open, onOpenChange }: CreateVveDialogProps) {
    const { t } = useTranslation();
    const { vvns, isLoading: vvnsLoading, refetch } = useAvailableVvns();
    const { createVve, isLoading: creating } = useCreateVve();

    const [selectedVvn, setSelectedVvn] = useState<AvailableVvn | null>(null);
    const [actualArrivalTime, setActualArrivalTime] = useState<string>(
        format(new Date(), "yyyy-MM-dd'T'HH:mm")
    );
    const [notes, setNotes] = useState('');
    const [step, setStep] = useState<'select' | 'confirm'>('select');

    const handleVvnSelect = (vvnId: string) => {
        const vvn = vvns.find((v) => v.id === Number(vvnId));
        if (vvn) {
            setSelectedVvn(vvn);
            setStep('confirm');
        }
    };

    const handleBack = () => {
        setStep('select');
        setSelectedVvn(null);
    };

    const handleCreate = async () => {
        if (!selectedVvn) return;

        const data: CreateVveData = {
            vvnId: selectedVvn.id,
            vesselIdentifier: selectedVvn.imoNumber,
            actualArrivalTime: new Date(actualArrivalTime).toISOString(),
            notes: notes || undefined,
        };

        const result = await createVve(data);
        if (result) {
            // Reset and close
            setSelectedVvn(null);
            setStep('select');
            setNotes('');
            setActualArrivalTime(format(new Date(), "yyyy-MM-dd'T'HH:mm"));
            onOpenChange(false);
        }
    };

    const handleOpenChange = (newOpen: boolean) => {
        if (!newOpen) {
            setSelectedVvn(null);
            setStep('select');
            setNotes('');
        } else {
            setActualArrivalTime(format(new Date(), "yyyy-MM-dd'T'HH:mm"));
            refetch();
        }
        onOpenChange(newOpen);
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Ship className="h-5 w-5" />
                        {step === 'select' ? t('vve.selectVvn') : t('vve.create')}
                    </DialogTitle>
                </DialogHeader>

                {step === 'select' && (
                    <div className="space-y-4">
                        {vvnsLoading ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="h-6 w-6 animate-spin" />
                            </div>
                        ) : vvns.length === 0 ? (
                            <div className="text-center text-muted-foreground py-8">
                                {t('vve.noApprovedVvns')}
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-80 overflow-y-auto">
                                {vvns.map((vvn) => (
                                    <button
                                        key={vvn.id}
                                        onClick={() => handleVvnSelect(String(vvn.id))}
                                        className="w-full text-left p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                                    >
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <div className="font-medium">
                                                    VVN-{vvn.id} • {displayImo(vvn.imoNumber)}
                                                </div>
                                                <div className="text-sm text-muted-foreground">
                                                    ETA: {format(new Date(vvn.estimatedArrival), 'MMM dd, yyyy HH:mm')}
                                                </div>
                                                {vvn.assignedDockId && (
                                                    <div className="text-sm text-muted-foreground">
                                                        Dock: {vvn.assignedDockId}
                                                    </div>
                                                )}
                                            </div>
                                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {step === 'confirm' && selectedVvn && (
                    <div className="space-y-4">
                        {/* VVN Info Summary */}
                        <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                            <div className="font-medium">
                                VVN-{selectedVvn.id} • {displayImo(selectedVvn.imoNumber)}
                            </div>
                            <div className="text-sm text-muted-foreground grid grid-cols-2 gap-2">
                                <div>
                                    <span className="font-medium">ETA:</span>{' '}
                                    {format(new Date(selectedVvn.estimatedArrival), 'MMM dd HH:mm')}
                                </div>
                                <div>
                                    <span className="font-medium">ETD:</span>{' '}
                                    {format(new Date(selectedVvn.estimatedDeparture), 'MMM dd HH:mm')}
                                </div>
                            </div>
                        </div>

                        {/* Actual Arrival Time */}
                        <div className="space-y-2">
                            <Label htmlFor="actualArrivalTime">
                                {t('vve.fields.actualArrivalTime')} *
                            </Label>
                            <Input
                                id="actualArrivalTime"
                                type="datetime-local"
                                value={actualArrivalTime}
                                onChange={(e) => setActualArrivalTime(e.target.value)}
                            />
                        </div>

                        {/* Notes */}
                        <div className="space-y-2">
                            <Label htmlFor="notes">{t('vve.fields.notes')}</Label>
                            <Textarea
                                id="notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder={t('vve.fields.notes')}
                                rows={3}
                            />
                        </div>

                        {/* Actions */}
                        <div className="flex justify-between pt-2">
                            <Button variant="outline" onClick={handleBack}>
                                {t('common.back')}
                            </Button>
                            <Button onClick={handleCreate} disabled={creating}>
                                {creating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                {t('vve.create')}
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
