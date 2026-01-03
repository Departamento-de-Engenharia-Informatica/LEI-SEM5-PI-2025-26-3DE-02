import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Tags, Pencil, Trash2, Search } from 'lucide-react';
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
import { useComplementaryTaskCategories, useComplementaryTaskCategoryMutations } from '@/presentation/hooks/complementary-task-category/useComplementaryTaskCategories';
import { ComplementaryTaskCategoryDialog } from '@/presentation/components/complementary-task-category/ComplementaryTaskCategoryDialog';
import {
    ComplementaryTaskCategory,
    CategoryType,
    CATEGORY_TYPE_LABELS
} from '@/domain/complementary-task-category/entities/ComplementaryTaskCategory';

export function ComplementaryTaskCategoriesPage() {
    const { t } = useTranslation();
    const [filters, setFilters] = useState<{ categoryType?: CategoryType; isActive?: boolean; search?: string }>({});
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<ComplementaryTaskCategory | null>(null);

    const { data: categories, isLoading } = useComplementaryTaskCategories(filters);
    const { deleteCategory } = useComplementaryTaskCategoryMutations();

    const handleCreate = () => {
        setSelectedCategory(null);
        setIsDialogOpen(true);
    };

    const handleEdit = (category: ComplementaryTaskCategory) => {
        setSelectedCategory(category);
        setIsDialogOpen(true);
    };

    const handleDelete = async (category: ComplementaryTaskCategory) => {
        if (confirm(t('complementaryTaskCategory.confirmDelete', 'Are you sure you want to delete this category?'))) {
            try {
                await deleteCategory.mutateAsync(category.id);
            } catch (error) {
                console.error('Failed to delete category:', error);
            }
        }
    };

    const getCategoryTypeColor = (categoryType: CategoryType) => {
        switch (categoryType) {
            case 'SafetyAndSecurity': return 'bg-red-500 hover:bg-red-600 border-transparent text-white';
            case 'Maintenance': return 'bg-orange-500 hover:bg-orange-600 border-transparent text-white';
            case 'CleaningAndHousekeeping': return 'bg-green-500 hover:bg-green-600 border-transparent text-white';
            case 'Other': return 'bg-gray-500 hover:bg-gray-600 border-transparent text-white';
            default: return 'outline';
        }
    };

    return (
        <div className="space-y-6">
            <Card className="shadow-enterprise">
                <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Tags className="h-5 w-5 text-primary" />
                            {t('complementaryTaskCategory.title', 'Complementary Task Categories')}
                        </CardTitle>
                        <Button
                            className="gap-2 bg-blue-600 text-white hover:bg-blue-700"
                            onClick={handleCreate}
                        >
                            <Plus className="h-4 w-4" />
                            {t('complementaryTaskCategory.create', 'Add Category')}
                        </Button>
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
                                    placeholder={t('complementaryTaskCategory.searchPlaceholder', 'Search by code, name or description...')}
                                    value={filters.search || ''}
                                    onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
                                    className="pl-9"
                                />
                            </div>
                        </div>

                        {/* Category Type Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('complementaryTaskCategory.filter.categoryType', 'Category Type')}
                            </label>
                            <Select
                                value={filters.categoryType || 'all'}
                                onValueChange={(v) => setFilters({ ...filters, categoryType: v === 'all' ? undefined : v as CategoryType })}
                            >
                                <SelectTrigger className="bg-background">
                                    <SelectValue placeholder={t('common.filter', 'Filter')} />
                                </SelectTrigger>
                                <SelectContent className="bg-background z-[100]">
                                    <SelectItem value="all">{t('common.all', 'All')}</SelectItem>
                                    <SelectItem value="SafetyAndSecurity">{t('complementaryTaskCategory.type.SafetyAndSecurity', 'Safety & Security')}</SelectItem>
                                    <SelectItem value="Maintenance">{t('complementaryTaskCategory.type.Maintenance', 'Maintenance')}</SelectItem>
                                    <SelectItem value="CleaningAndHousekeeping">{t('complementaryTaskCategory.type.CleaningAndHousekeeping', 'Cleaning & Housekeeping')}</SelectItem>
                                    <SelectItem value="Other">{t('complementaryTaskCategory.type.Other', 'Other')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Status Filter */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                {t('complementaryTaskCategory.filter.status', 'Status')}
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
                        {categories ? t('complementaryTaskCategory.results', 'Showing {{count}} category(ies)', { count: categories.length }) : 'Loading...'}
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('complementaryTaskCategory.table.code', 'Code')}</TableHead>
                                <TableHead>{t('complementaryTaskCategory.table.name', 'Name')}</TableHead>
                                <TableHead>{t('complementaryTaskCategory.table.type', 'Type')}</TableHead>
                                <TableHead>{t('complementaryTaskCategory.table.duration', 'Default Duration')}</TableHead>
                                <TableHead>{t('complementaryTaskCategory.table.impact', 'Expected Impact')}</TableHead>
                                <TableHead>{t('complementaryTaskCategory.table.status', 'Status')}</TableHead>
                                <TableHead className="w-[100px] text-right pr-4">{t('common.actions', 'Actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">{t('common.loading', 'Loading...')}</TableCell>
                                </TableRow>
                            ) : categories?.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                        {t('complementaryTaskCategory.noRecords', 'No categories found.')}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                categories?.map((category) => (
                                    <TableRow
                                        key={category.id}
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => handleEdit(category)}
                                    >
                                        <TableCell className="font-mono font-medium">{category.code}</TableCell>
                                        <TableCell className="font-medium">{category.name}</TableCell>
                                        <TableCell>
                                            <Badge className={getCategoryTypeColor(category.categoryType)} variant="default">
                                                {t(`complementaryTaskCategory.type.${category.categoryType}`, CATEGORY_TYPE_LABELS[category.categoryType])}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            {category.defaultDurationMinutes ? (
                                                <Badge variant="outline" className="font-mono">
                                                    {category.defaultDurationMinutes >= 60
                                                        ? `${Math.floor(category.defaultDurationMinutes / 60)}h ${category.defaultDurationMinutes % 60}m`
                                                        : `${category.defaultDurationMinutes}m`
                                                    }
                                                </Badge>
                                            ) : (
                                                <span className="text-muted-foreground">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {category.expectedImpact || <span className="text-muted-foreground">-</span>}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={category.isActive ? 'default' : 'secondary'}>
                                                {category.isActive ? t('common.active', 'Active') : t('common.inactive', 'Inactive')}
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
                                                        handleEdit(category);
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
                                                        handleDelete(category);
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

            <ComplementaryTaskCategoryDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                category={selectedCategory}
            />
        </div>
    );
}

export default ComplementaryTaskCategoriesPage;

