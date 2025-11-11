import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Plus, LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

interface EntityListHeaderProps {
  title: string;
  description?: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onAdd: () => void;
  addButtonText?: string;
  searchPlaceholder?: string;
  icon?: LucideIcon;
  extraActions?: ReactNode;
}

export function EntityListHeader({
  title,
  description,
  searchQuery,
  onSearchChange,
  onAdd,
  addButtonText = 'Add New',
  searchPlaceholder = 'Search...',
  icon: Icon,
  extraActions,
}: EntityListHeaderProps) {
  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {description && (
            <p className="text-muted-foreground mt-1">{description}</p>
          )}
        </div>
      </div>

      <Card className="shadow-enterprise">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {Icon && <Icon className="h-5 w-5 text-primary" />}
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9"
              />
            </div>
            {extraActions}
            <Button
              className="gap-2 bg-blue-600 text-white hover:bg-primary/90"
              onClick={onAdd}
            >
              <Plus className="h-4 w-4" />
              {addButtonText}
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

