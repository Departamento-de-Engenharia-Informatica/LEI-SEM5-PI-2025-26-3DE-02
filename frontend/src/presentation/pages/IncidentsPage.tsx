import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { Plus, AlertTriangle, CheckCircle, AlertOctagon, Trash2 } from 'lucide-react';
import { Button } from '@/presentation/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/presentation/components/ui/card';
import { Badge } from '@/presentation/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/presentation/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/presentation/components/ui/select';
import { useIncidents, useIncidentMutations, IncidentFilters } from '@/presentation/hooks/incident/useIncidents';
import { IncidentDialog } from '@/presentation/components/incident/IncidentDialog';
import { ResolveIncidentDialog } from '@/presentation/components/incident/ResolveIncidentDialog';
import { Incident, IncidentSeverity, IncidentStatus } from '@/domain/incident/entities/Incident';

export function IncidentsPage() {
    const { t } = useTranslation();
    const [filters, setFilters] = useState<IncidentFilters>({});
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
    const [isResolveDialogOpen, setIsResolveDialogOpen] = useState(false);
    const [incidentToResolve, setIncidentToResolve] = useState<Incident | null>(null);

    const { data: incidents, isLoading } = useIncidents(filters);
    const { updateIncident, deleteIncident } = useIncidentMutations();

    const handleCreate = () => {
        setSelectedIncident(null);
        setIsDialogOpen(true);
    };

    const handleEdit = (incident: Incident) => {
        setSelectedIncident(incident);
        setIsDialogOpen(true);
    };

    const handleResolve = (incident: Incident) => {
        setIncidentToResolve(incident);
        setIsResolveDialogOpen(true);
    };

    const handleDelete = async (incident: Incident) => {
        if (confirm(t('incident.confirmDelete', 'Are you sure you want to delete this incident?'))) {
            try {
                await deleteIncident.mutateAsync(incident.id);
            } catch (error) {
                console.error('Failed to delete incident:', error);
            }
        }
    };

    const getSeverityColor = (severity: IncidentSeverity) => {
        switch (severity) {
            case 'Critical': return 'bg-red-600 hover:bg-red-700 border-transparent text-white';
            case 'Major': return 'bg-orange-500 hover:bg-orange-600 border-transparent text-white';
            case 'Minor': return 'bg-blue-500 hover:bg-blue-600 border-transparent text-white';
            default: return 'outline';
        }
    };

    const getStatusIcon = (status: IncidentStatus) => {
        return status === 'Active' ? <AlertTriangle className="h-4 w-4 text-orange-500" /> : <CheckCircle className="h-4 w-4 text-green-500" />;
    };

    return (
        <div className="space-y-6">
            <Card className="shadow-enterprise">
                <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <AlertOctagon className="h-5 w-5 text-primary" />
                            {t('incident.title', 'Incident Management')}
                        </CardTitle>
                        <Button
                            className="gap-2 bg-blue-600 text-white hover:bg-blue-700"
                            onClick={handleCreate}
                        >
                            <Plus className="h-4 w-4" />
                            {t('incident.create', 'Report Incident')}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        {/* Status Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('incident.filter.status', 'Status')}
                            </label>
                            <Select
                                value={filters.status || 'all'}
                                onValueChange={(v) => setFilters({ ...filters, status: v === 'all' ? undefined : v as IncidentStatus })}
                            >
                                <SelectTrigger className="bg-background">
                                    <SelectValue placeholder={t('common.filter', 'Filter')} />
                                </SelectTrigger>
                                <SelectContent className="bg-background z-[100]">
                                    <SelectItem value="all">{t('common.all', 'All')}</SelectItem>
                                    <SelectItem value="Active">{t('incident.status.Active', 'Active')}</SelectItem>
                                    <SelectItem value="Resolved">{t('incident.status.Resolved', 'Resolved')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Severity Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('incident.filter.severity', 'Severity')}
                            </label>
                            <Select
                                value={filters.severity || 'all'}
                                onValueChange={(v) => setFilters({ ...filters, severity: v === 'all' ? undefined : v as IncidentSeverity })}
                            >
                                <SelectTrigger className="bg-background">
                                    <SelectValue placeholder={t('common.filter', 'Filter')} />
                                </SelectTrigger>
                                <SelectContent className="bg-background z-[100]">
                                    <SelectItem value="all">{t('common.all', 'All')}</SelectItem>
                                    <SelectItem value="Critical">{t('incident.severity.Critical', 'Critical')}</SelectItem>
                                    <SelectItem value="Major">{t('incident.severity.Major', 'Major')}</SelectItem>
                                    <SelectItem value="Minor">{t('incident.severity.Minor', 'Minor')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Clear Filters - Aligned to bottom */}
                        <div>
                            <Button variant="ghost" onClick={() => setFilters({})} className="w-full md:w-auto">
                                {t('common.clearFilters', 'Clear Filters')}
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card className="shadow-enterprise">
                <CardContent className="pt-6">
                    <div className="text-sm text-muted-foreground mb-4">
                        {incidents ? t('incident.results', 'Showing {{count}} incident(s)', { count: incidents.length }) : 'Loading...'}
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('incident.table.status', 'Status')}</TableHead>
                                <TableHead>{t('incident.table.severity', 'Severity')}</TableHead>
                                <TableHead>{t('incident.table.title', 'Title')}</TableHead>
                                <TableHead>{t('incident.table.time', 'Time')}</TableHead>
                                <TableHead>{t('incident.table.duration', 'Duration')}</TableHead>
                                <TableHead>{t('incident.table.reportedBy', 'Reported By')}</TableHead>
                                <TableHead className="w-[100px] text-right pr-4">{t('common.actions', 'Actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">{t('common.loading', 'Loading...')}</TableCell>
                                </TableRow>
                            ) : incidents?.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                        {t('incident.noRecords', 'No incidents found.')}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                incidents?.map((incident) => (
                                    <TableRow
                                        key={incident.id}
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => handleEdit(incident)}
                                    >
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                {getStatusIcon(incident.status)}
                                                <span>{t(`incident.status.${incident.status}`, incident.status)}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge className={getSeverityColor(incident.severity)} variant="default">
                                                {t(`incident.severity.${incident.severity}`, incident.severity)}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="font-medium">{incident.title}</TableCell>
                                        <TableCell>
                                            <div className="flex flex-col text-sm">
                                                <span>{format(new Date(incident.startTime), 'PP p')}</span>
                                                {incident.endTime && (
                                                    <span className="text-muted-foreground text-xs">
                                                        to {format(new Date(incident.endTime), 'p')}
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {incident.durationMinutes ? (
                                                <Badge variant="outline" className="font-mono">
                                                    {Math.floor(incident.durationMinutes / 60)}h {incident.durationMinutes % 60}m
                                                </Badge>
                                            ) : (
                                                <span className="text-muted-foreground">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {incident.createdByName}
                                        </TableCell>
                                        <TableCell onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center justify-end gap-2 pr-2">
                                                {incident.status === 'Active' && (
                                                    <Button
                                                        size="sm"
                                                        variant="default"
                                                        title={t('incident.actions.resolve', 'Resolve Incident')}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleResolve(incident);
                                                        }}
                                                        className="bg-blue-600 hover:bg-blue-700"
                                                    >
                                                        <CheckCircle className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    title={t('common.delete', 'Delete')}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDelete(incident);
                                                    }}
                                                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <IncidentDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                incident={selectedIncident}
            />

            <ResolveIncidentDialog
                open={isResolveDialogOpen}
                onOpenChange={setIsResolveDialogOpen}
                incident={incidentToResolve}
                onSuccess={() => setIncidentToResolve(null)}
            />
        </div >
    );
}


