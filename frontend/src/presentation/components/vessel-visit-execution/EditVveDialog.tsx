import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/presentation/components/ui/dialog';
import { Button } from '@/presentation/components/ui/button';
import { Label } from '@/presentation/components/ui/label';
import { Textarea } from '@/presentation/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/presentation/components/ui/select';
import { Loader2, Ship } from 'lucide-react';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import {
    VesselVisitExecution,
    VveStatus,
    UpdateVveData,
} from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';
import { useUpdateVve } from '@/presentation/hooks/vessel-visit-execution/useVesselVisitExecution';
import { displayImo } from '@/presentation/utils/format';

interface EditVveDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    vve: VesselVisitExecution | null;
}

export function EditVveDialog({ open, onOpenChange, vve }: EditVveDialogProps) {
    const { t } = useTranslation();
    const { updateVve, isLoading } = useUpdateVve();
    const [status, setStatus] = useState<VveStatus>(VveStatus.InProgress);
    const [notes, setNotes] = useState('');

    // Sync state with vve prop when it changes or dialog opens
    useEffect(() => {
        if (vve && open) {
            setStatus(vve.status);
            setNotes(vve.notes || '');
        }
    }, [vve, open]);


    const handleSave = async () => {
        if (!vve) return;

        const data: UpdateVveData = {};
        if (status && status !== vve.status) {
            data.status = status;
        }
        if (notes !== (vve.notes || '')) {
            data.notes = notes;
        }

        // Only update if there are changes
        if (Object.keys(data).length === 0) {
            onOpenChange(false);
            return;
        }

        const result = await updateVve(vve.id, data);
        if (result) {
            onOpenChange(false);
        }
    };

    if (!vve) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Ship className="h-5 w-5" />
                        {t('vve.edit')} {vve.id}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* VVE Info Summary */}
                    <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                        <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                                <span className="font-medium">{t('vve.fields.vvnId')}:</span> VVN-{vve.vvnId}
                            </div>
                            <div>
                                <span className="font-medium">{t('vve.fields.vesselIdentifier')}:</span>{' '}
                                {displayImo(vve.vesselIdentifier)}
                            </div>
                            <div className="col-span-2">
                                <span className="font-medium">{t('vve.fields.actualArrivalTime')}:</span>{' '}
                                {format(new Date(vve.actualArrivalTime), 'MMM dd, yyyy HH:mm')}
                            </div>
                            <div className="col-span-2">
                                <span className="font-medium">{t('vve.fields.createdBy')}:</span>{' '}
                                {vve.createdByName}
                            </div>
                        </div>
                    </div>

                    {/* Status */}
                    <div className="space-y-2">
                        <Label htmlFor="status">{t('vve.fields.status')}</Label>
                        <Select
                            value={status}
                            onValueChange={(value) => setStatus(value as VveStatus)}
                        >
                            <SelectTrigger className="bg-background">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-background z-[100]">
                                {Object.values(VveStatus).map((s) => (
                                    <SelectItem key={s} value={s}>
                                        {t(`vve.status.${s}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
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
                    <div className="flex justify-end gap-2 pt-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            {t('common.cancel')}
                        </Button>
                        <Button onClick={handleSave} disabled={isLoading}>
                            {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            {t('common.save')}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
