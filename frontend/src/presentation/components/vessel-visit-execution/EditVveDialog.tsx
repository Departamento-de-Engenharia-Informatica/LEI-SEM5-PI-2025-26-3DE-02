import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/presentation/components/ui/dialog';
import { Button } from '@/presentation/components/ui/button';
import { Label } from '@/presentation/components/ui/label';
import { Input } from '@/presentation/components/ui/input';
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
    const [berthingTime, setBerthingTime] = useState('');
    const [unberthingTime, setUnberthingTime] = useState('');
    const [actualDepartureTime, setActualDepartureTime] = useState('');

    // Sync state with vve prop when it changes or dialog opens
    useEffect(() => {
        if (vve && open) {
            setStatus(vve.status);
            setNotes(vve.notes || '');
            setBerthingTime(
                vve.berthingTime
                    ? format(new Date(vve.berthingTime), "yyyy-MM-dd'T'HH:mm")
                    : ''
            );
            setUnberthingTime(
                vve.unberthingTime
                    ? format(new Date(vve.unberthingTime), "yyyy-MM-dd'T'HH:mm")
                    : ''
            );
            setActualDepartureTime(
                vve.actualDepartureTime
                    ? format(new Date(vve.actualDepartureTime), "yyyy-MM-dd'T'HH:mm")
                    : ''
            );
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

        // Handle berthing time
        const currentBerthing = vve.berthingTime
            ? format(new Date(vve.berthingTime), "yyyy-MM-dd'T'HH:mm")
            : '';
        if (berthingTime !== currentBerthing) {
            data.berthingTime = berthingTime
                ? new Date(berthingTime).toISOString()
                : undefined;
        }

        // Handle unberthing time
        const currentUnberthing = vve.unberthingTime
            ? format(new Date(vve.unberthingTime), "yyyy-MM-dd'T'HH:mm")
            : '';
        if (unberthingTime !== currentUnberthing) {
            data.unberthingTime = unberthingTime
                ? new Date(unberthingTime).toISOString()
                : undefined;
        }

        // Handle departure time
        const currentDeparture = vve.actualDepartureTime
            ? format(new Date(vve.actualDepartureTime), "yyyy-MM-dd'T'HH:mm")
            : '';
        if (actualDepartureTime !== currentDeparture) {
            data.actualDepartureTime = actualDepartureTime
                ? new Date(actualDepartureTime).toISOString()
                : undefined;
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

    const arrivalDateTime = format(new Date(vve.actualArrivalTime), "yyyy-MM-dd'T'HH:mm");

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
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
                            {vve.estimatedArrival && (
                                <div className="col-span-2 text-muted-foreground">
                                    <span className="font-medium">{t('vve.fields.estimatedArrival')}:</span>{' '}
                                    {format(new Date(vve.estimatedArrival), 'MMM dd, yyyy HH:mm')}
                                </div>
                            )}
                            {vve.estimatedDeparture && (
                                <div className="col-span-2 text-muted-foreground">
                                    <span className="font-medium">{t('vve.fields.estimatedDeparture')}:</span>{' '}
                                    {format(new Date(vve.estimatedDeparture), 'MMM dd, yyyy HH:mm')}
                                </div>
                            )}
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

                    {/* Time Tracking Section */}
                    <div className="space-y-3 border rounded-lg p-4">
                        <h4 className="font-medium text-sm">{t('vve.timeTracking')}</h4>

                        {/* Berthing Time */}
                        <div className="space-y-1">
                            <Label htmlFor="berthingTime">{t('vve.fields.berthingTime')}</Label>
                            <Input
                                id="berthingTime"
                                type="datetime-local"
                                value={berthingTime}
                                onChange={(e) => setBerthingTime(e.target.value)}
                                min={arrivalDateTime}
                            />
                        </div>

                        {/* Unberthing Time */}
                        <div className="space-y-1">
                            <Label htmlFor="unberthingTime">{t('vve.fields.unberthingTime')}</Label>
                            <Input
                                id="unberthingTime"
                                type="datetime-local"
                                value={unberthingTime}
                                onChange={(e) => setUnberthingTime(e.target.value)}
                                min={berthingTime || arrivalDateTime}
                            />
                        </div>

                        {/* Actual Departure Time */}
                        <div className="space-y-1">
                            <Label htmlFor="actualDepartureTime">{t('vve.fields.actualDepartureTime')}</Label>
                            <Input
                                id="actualDepartureTime"
                                type="datetime-local"
                                value={actualDepartureTime}
                                onChange={(e) => setActualDepartureTime(e.target.value)}
                                min={unberthingTime || berthingTime || arrivalDateTime}
                            />
                        </div>

                        <p className="text-xs text-muted-foreground">
                            {t('vve.timeTrackingHelp')}
                        </p>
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
