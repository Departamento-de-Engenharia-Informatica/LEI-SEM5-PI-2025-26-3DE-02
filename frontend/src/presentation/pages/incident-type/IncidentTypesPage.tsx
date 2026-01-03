import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, AlertTriangle, Pencil, Trash2, Search, Network } from 'lucide-react';
import { Button } from '@/presentation/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/presentation/components/ui/card';
import { Badge } from '@/presentation/components/ui/badge';
import { Input } from '@/presentation/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/presentation/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/presentation/components/ui/select';
import { useIncidentTypes, useDeleteIncidentType } from '@/modules/incident-type';
import { IncidentTypeDialog } from '@/presentation/components/incident-type/IncidentTypeDialog';
import { IncidentTypeTree } from '@/presentation/components/incident-type/IncidentTypeTree';
import {
    IncidentType,
    IncidentSeverity,
    SEVERITY_LABELS
} from '@/domain/incident-type/entities/IncidentType';

export function IncidentTypesPage() {
    const { t } = useTranslation();
    const [filters, setFilters] = useState<{ 
        parentId?: string | null; 
        isActive?: boolean; 
        search?: string;
        severity?: IncidentSeverity;
    }>({});
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedType, setSelectedType] = useState<IncidentType | null>(null);
    const [viewMode, setViewMode] = useState<'flat' | 'hierarchy'>('flat');

    const { incidentTypes, loading, refetch } = useIncidentTypes(filters);
    const { deleteIncidentType } = useDeleteIncidentType();

    const handleCreate = () => {
        setSelectedType(null);
        setIsDialogOpen(true);
    };

    const handleEdit = (type: IncidentType) => {
        setSelectedType(type);
        setIsDialogOpen(true);
    };

    const handleDelete = async (type: IncidentType) => {
        if (confirm(t('incidentType.confirmDelete', 'Are you sure you want to delete this incident type?'))) {
            try {
                await deleteIncidentType(type.id);
                refetch();
            } catch (error: any) {
                alert(error.message || 'Failed to delete incident type');
            }
        }
    };

    const getSeverityColor = (severity: IncidentSeverity) => {
        switch (severity) {
            case 'Critical': return 'bg-red-500 hover:bg-red-600 border-transparent text-white';
            case 'Major': return 'bg-yellow-500 hover:bg-yellow-600 border-transparent text-white';
            case 'Minor': return 'bg-blue-500 hover:bg-blue-600 border-transparent text-white';
            default: return 'outline';
        }
    };


    const hierarchy = useMemo(() => {
        if (viewMode !== 'hierarchy' || !incidentTypes) {
            return [];
        }

        // Build hierarchy structure
        const typeMap = new Map<string, IncidentType & { children: IncidentType[] }>();
        const roots: (IncidentType & { children: IncidentType[] })[] = [];

        incidentTypes.forEach(type => {
            typeMap.set(type.id, { ...type, children: [] });
        });

        incidentTypes.forEach(type => {
            const node = typeMap.get(type.id)!;
            if (type.parentId) {
                const parent = typeMap.get(type.parentId);
                if (parent) {
                    parent.children.push(node);
                } else {
                    roots.push(node);
                }
            } else {
                roots.push(node);
            }
        });

        return roots;
    }, [viewMode, incidentTypes]);

    return (
        <div className="space-y-6">
            <Card className="shadow-enterprise">
                <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-primary" />
                            {t('incidentType.title', 'Incident Types')}
                        </CardTitle>
                        <div className="flex items-center gap-2">
                            <Button
                                variant={viewMode === 'flat' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setViewMode('flat')}
                            >
                                {t('incidentType.viewFlat', 'Flat View')}
                            </Button>
                            <Button
                                variant={viewMode === 'hierarchy' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setViewMode('hierarchy')}
                            >
                                <Network className="h-4 w-4 mr-2" />
                                {t('incidentType.viewHierarchy', 'Hierarchy View')}
                            </Button>
                            <Button
                                className="gap-2 bg-blue-600 text-white hover:bg-blue-700"
                                onClick={handleCreate}
                            >
                                <Plus className="h-4 w-4" />
                                {t('incidentType.create', 'Add Incident Type')}
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        {/* Search */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('common.search', 'Search')}
                            </label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder={t('incidentType.searchPlaceholder', 'Search by code, name or description...')}
                                    value={filters.search || ''}
                                    onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
                                    className="pl-9"
                                />
                            </div>
                        </div>

                        {/* Severity Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('incidentType.filter.severity', 'Severity')}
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
                                    <SelectItem value="Minor">{t('incidentType.severity.Minor', 'Minor')}</SelectItem>
                                    <SelectItem value="Major">{t('incidentType.severity.Major', 'Major')}</SelectItem>
                                    <SelectItem value="Critical">{t('incidentType.severity.Critical', 'Critical')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Status Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('incidentType.filter.status', 'Status')}
                            </label>
                            <Select
                                value={filters.isActive === undefined ? 'all' : filters.isActive ? 'active' : 'inactive'}
                                onValueChange={(v) => setFilters({ ...filters, isActive: v === 'all' ? undefined : v === 'active' })}
                            >
                                <SelectTrigger className="bg-background">
                                    <SelectValue placeholder={t('common.filter', 'Filter')} />
                                </SelectTrigger>
                                <SelectContent className="bg-background z-[100]">
                                    <SelectItem value="all">{t('common.all', 'All')}</SelectItem>
                                    <SelectItem value="active">{t('common.active', 'Active')}</SelectItem>
                                    <SelectItem value="inactive">{t('common.inactive', 'Inactive')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Clear Filters */}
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
                        {incidentTypes ? t('incidentType.results', 'Showing {{count}} incident type(s)', { count: incidentTypes.length }) : 'Loading...'}
                    </div>
                    
                    {loading ? (
                        <div className="text-center py-8 text-muted-foreground">
                            {t('common.loading', 'Loading...')}
                        </div>
                    ) : incidentTypes?.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            {t('incidentType.noRecords', 'No incident types found.')}
                        </div>
                    ) : viewMode === 'hierarchy' ? (
                        <IncidentTypeTree
                            hierarchy={hierarchy}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                            getSeverityColor={getSeverityColor}
                            t={t}
                        />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('incidentType.table.code', 'Code')}</TableHead>
                                    <TableHead>{t('incidentType.table.name', 'Name')}</TableHead>
                                    <TableHead>{t('incidentType.table.severity', 'Severity')}</TableHead>
                                    <TableHead>{t('incidentType.table.description', 'Description')}</TableHead>
                                    <TableHead>{t('incidentType.table.status', 'Status')}</TableHead>
                                    <TableHead className="w-[100px] text-right pr-4">{t('common.actions', 'Actions')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {incidentTypes?.map((type) => (
                                    <TableRow
                                        key={type.id}
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => handleEdit(type)}
                                    >
                                        <TableCell className="font-mono font-medium">{type.code}</TableCell>
                                        <TableCell className="font-medium">{type.name}</TableCell>
                                        <TableCell>
                                            <Badge className={getSeverityColor(type.severity)} variant="default">
                                                {t(`incidentType.severity.${type.severity}`, SEVERITY_LABELS[type.severity])}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="max-w-md truncate">{type.description}</TableCell>
                                        <TableCell>
                                            <Badge variant={type.isActive ? 'default' : 'secondary'}>
                                                {type.isActive ? t('common.active', 'Active') : t('common.inactive', 'Inactive')}
                                            </Badge>
                                        </TableCell>
                                        <TableCell onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center justify-end gap-2 pr-2">
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    title={t('common.edit', 'Edit')}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleEdit(type);
                                                    }}
                                                    className="text-muted-foreground hover:text-primary"
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    title={t('common.delete', 'Delete')}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDelete(type);
                                                    }}
                                                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <IncidentTypeDialog
                open={isDialogOpen}
                onOpenChange={(open) => {
                    setIsDialogOpen(open);
                    if (!open) {
                        refetch();
                    }
                }}
                incidentType={selectedType}
            />
        </div>
    );
}

