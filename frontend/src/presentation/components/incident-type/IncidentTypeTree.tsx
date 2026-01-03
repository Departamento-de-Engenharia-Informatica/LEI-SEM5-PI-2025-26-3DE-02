import { useState } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Pencil, Trash2 } from 'lucide-react';
import { IncidentType, SEVERITY_LABELS } from '@/domain/incident-type/entities/IncidentType';

interface IncidentTypeTreeNodeProps {
    type: IncidentType & { children: IncidentType[] };
    level: number;
    onEdit: (type: IncidentType) => void;
    onDelete: (type: IncidentType) => void;
    getSeverityColor: (severity: string) => string;
    t: (key: string, fallback?: string) => string;
}

function IncidentTypeTreeNode({ 
    type, 
    level, 
    onEdit, 
    onDelete, 
    getSeverityColor, 
    t 
}: IncidentTypeTreeNodeProps) {
    const [isExpanded, setIsExpanded] = useState(true);
    const hasChildren = type.children && type.children.length > 0;

    return (
        <div className="select-none">
            <div
                className="flex items-center gap-2 py-2 px-3 hover:bg-muted/50 rounded-md group cursor-pointer"
                style={{ paddingLeft: `${level * 24 + 12}px` }}
                onClick={() => hasChildren && setIsExpanded(!isExpanded)}
            >
                {/* Expand/Collapse Icon */}
                <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                    {hasChildren ? (
                        isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )
                    ) : (
                        <span className="w-4 h-4 border-l-2 border-b-2 border-muted-foreground/30 -mt-2 ml-2" />
                    )}
                </div>

                {/* Content */}
                <div className="flex-1 flex items-center gap-3 min-w-0">
                    {/* Code */}
                    <span className="font-mono font-medium text-sm flex-shrink-0">
                        {type.code}
                    </span>

                    {/* Name */}
                    <span className="font-medium flex-shrink-0">
                        {type.name}
                    </span>

                    {/* Severity Badge */}
                    <Badge className={`${getSeverityColor(type.severity)} flex-shrink-0`} variant="default">
                        {t(`incidentType.severity.${type.severity}`, SEVERITY_LABELS[type.severity])}
                    </Badge>

                    {/* Description */}
                    <span className="text-sm text-muted-foreground truncate flex-1">
                        {type.description}
                    </span>

                    {/* Status Badge */}
                    <Badge variant={type.isActive ? 'default' : 'secondary'} className="flex-shrink-0">
                        {type.isActive ? t('common.active', 'Active') : t('common.inactive', 'Inactive')}
                    </Badge>
                </div>

                {/* Actions */}
                <div 
                    className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Button
                        size="sm"
                        variant="ghost"
                        title={t('common.edit', 'Edit')}
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit(type);
                        }}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                    >
                        <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        title={t('common.delete', 'Delete')}
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(type);
                        }}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </div>

            {/* Children */}
            {hasChildren && isExpanded && (
                <div>
                    {type.children.map((child) => (
                        <IncidentTypeTreeNode
                            key={child.id}
                            type={child as IncidentType & { children: IncidentType[] }}
                            level={level + 1}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            getSeverityColor={getSeverityColor}
                            t={t}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

interface IncidentTypeTreeProps {
    hierarchy: (IncidentType & { children: IncidentType[] })[];
    onEdit: (type: IncidentType) => void;
    onDelete: (type: IncidentType) => void;
    getSeverityColor: (severity: string) => string;
    t: (key: string, fallback?: string) => string;
}

export function IncidentTypeTree({ 
    hierarchy, 
    onEdit, 
    onDelete, 
    getSeverityColor, 
    t 
}: IncidentTypeTreeProps) {
    if (!hierarchy || hierarchy.length === 0) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                {t('incidentType.noRecords', 'No incident types found.')}
            </div>
        );
    }

    return (
        <div className="space-y-1">
            {hierarchy.map((type) => (
                <IncidentTypeTreeNode
                    key={type.id}
                    type={type}
                    level={0}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    getSeverityColor={getSeverityColor}
                    t={t}
                />
            ))}
        </div>
    );
}

