import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/presentation/components/ui/table';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import {
    VesselVisitExecution,
    VveStatus,
} from '@/domain/vessel-visit-execution/entities/VesselVisitExecution';
import { format } from 'date-fns';
import { Edit, Eye } from 'lucide-react';
import { displayImo } from '@/presentation/utils/format';
import { useTranslation } from 'react-i18next';

interface VveTableProps {
    vves: VesselVisitExecution[];
    onRowClick?: (vve: VesselVisitExecution) => void;
    onEdit?: (vve: VesselVisitExecution) => void;
}

const statusColors: Record<VveStatus, string> = {
    [VveStatus.InProgress]: 'bg-blue-500',
    [VveStatus.Completed]: 'bg-green-500',
    [VveStatus.Cancelled]: 'bg-gray-500',
};

export function VesselVisitExecutionTable({
    vves,
    onRowClick,
    onEdit,
}: VveTableProps) {
    const { t } = useTranslation();

    if (vves.length === 0) {
        return (
            <div className="rounded-md border">
                <Table>
                    <VveTableHeader />
                    <TableBody>
                        <TableRow>
                            <TableCell colSpan={7} className="text-center text-muted-foreground">
                                {t('vve.noRecords')}
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </div>
        );
    }

    return (
        <div className="rounded-md border">
            <Table>
                <VveTableHeader />
                <TableBody>
                    {vves.map((vve) => (
                        <VveTableRow
                            key={vve.id}
                            vve={vve}
                            onClick={() => onRowClick?.(vve)}
                            onEdit={onEdit}
                        />
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

function VveTableHeader() {
    const { t } = useTranslation();
    return (
        <TableHeader>
            <TableRow>
                <TableHead>{t('vve.fields.id')}</TableHead>
                <TableHead>{t('vve.fields.vvnId')}</TableHead>
                <TableHead>{t('vve.fields.vesselIdentifier')}</TableHead>
                <TableHead>{t('vve.fields.actualArrivalTime')}</TableHead>
                <TableHead>{t('vve.fields.status')}</TableHead>
                <TableHead>{t('vve.fields.createdBy')}</TableHead>
                <TableHead>{t('common.actions')}</TableHead>
            </TableRow>
        </TableHeader>
    );
}

interface VveRowProps {
    vve: VesselVisitExecution;
    onClick?: () => void;
    onEdit?: (vve: VesselVisitExecution) => void;
}

function VveTableRow({ vve, onClick, onEdit }: VveRowProps) {
    const { t } = useTranslation();

    return (
        <TableRow
            className="cursor-pointer hover:bg-muted/50"
            onClick={onClick}
        >
            <TableCell className="font-medium font-mono">{vve.id}</TableCell>
            <TableCell>VVN-{vve.vvnId}</TableCell>
            <TableCell>{displayImo(vve.vesselIdentifier)}</TableCell>
            <TableCell>
                {format(new Date(vve.actualArrivalTime), 'MMM dd, yyyy HH:mm')}
            </TableCell>
            <TableCell>
                <Badge className={statusColors[vve.status]}>
                    {t(`vve.status.${vve.status}`)}
                </Badge>
            </TableCell>
            <TableCell>{vve.createdByName}</TableCell>
            <TableCell>
                <div className="flex gap-1">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit?.(vve);
                        }}
                        title={t('common.edit')}
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                </div>
            </TableCell>
        </TableRow>
    );
}
