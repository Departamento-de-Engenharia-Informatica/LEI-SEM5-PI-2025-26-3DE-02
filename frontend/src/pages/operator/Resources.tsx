import { useEntityList } from '@/hooks/useEntityList';
import { resourceService, Resource as ResourceEntity, ResourceKind, ResourceStatus } from '@/services/resourceService';
import { useFormDialog } from '@/hooks/useFormDialog';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { EntityListHeader } from '@/components/shared/EntityListHeader';
import { Box, Boxes, Construction, Truck, MoreVertical } from 'lucide-react';
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Table } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ResourceFormDialog } from '@/components/forms/ResourceForm';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function Resources() {
  const {
    filteredData: resources,
    isLoading,
    isError,
    searchQuery,
    setSearchQuery,
  } = useEntityList({
    queryKey: 'resources',
    queryFn: resourceService.getAll,
    searchFields: ['code', 'description', 'kind', 'status'],
  });

  const formDialog = useFormDialog<ResourceEntity>();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const changeStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ResourceStatus }) =>
      resourceService.changeStatus(id, status),
    onSuccess: (data) => {
      toast({
        title: '✅ Status Updated',
        description: `Resource status changed to ${data.status}`,
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || 'Failed to update status';
      toast({
        title: '❌ Error',
        description: message,
        variant: 'destructive',
        duration: 5000,
      });
    },
  });

  const handleStatusChange = (id: number, status: ResourceStatus, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent row click
    changeStatusMutation.mutate({ id, status });
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading resources..." />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-screen w-full items-center justify-center rounded-md border border-destructive bg-red-50 p-4 text-center text-destructive">
        <p>An error occurred while fetching data. Please try again later.</p>
      </div>
    );
  }

  const getResourceIcon = (kind: ResourceKind) => {
    switch (kind) {
      case "Crane_Fixed":
        return <Construction className="h-4 w-4" />;
      case "Crane_Mobile":
        return <Construction className="h-4 w-4" />;
      case "Truck":
        return <Truck className="h-4 w-4" />;
      case "Other":
        return <Box className="h-4 w-4" />;
    }
  };

  const getResourceBadge = (kind: ResourceKind) => {
    const variants: Record<ResourceKind, "default" | "secondary" | "outline"> = {
      Crane_Fixed: "default",
      Crane_Mobile: "default",
      Truck: "secondary",
      Other: "outline",
    };
    const classNames: Record<ResourceKind, string> = {
      Crane_Fixed: "bg-blue-100 text-blue-800",
      Crane_Mobile: "bg-blue-100 text-blue-800",
      Truck: "bg-green-100 text-green-800",
      Other: "bg-gray-100 text-gray-800",
    };
    return (
      <Badge variant={variants[kind]} className={classNames[kind] + "gap-1"}>
        {getResourceIcon(kind)}
        {kind}
      </Badge>
    );
  }

  const getStatusBadge = (status: string) => {
    if (status === 'Active') {
      return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-500">{status}</Badge>;
    } else if (status === 'Inactive') {
      return <Badge variant="outline" className="bg-red-100 text-red-800 border-red-500">{status}</Badge>;
    }else if(status === 'UnderMaintenance'){
      return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-500">{status}</Badge>;
    } else {
      return <Badge variant="secondary">N/A</Badge>;
    }
  }

  return (
    <div className="space-y-6">
      <EntityListHeader
        title="Resource Management"
        description="Monitor and manage all resource operations"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={formDialog.openCreate}
        addButtonText="Register Resource"
        searchPlaceholder="Search by code, description, kind and status..."
        icon={Boxes}
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kind</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Assigned Area</TableHead>
              <TableHead>Setup Time (min)</TableHead>
              <TableHead>Qualifications</TableHead>
              <TableHead>Operational Capacity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {resources.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground">
                  No resources found
                </TableCell>
              </TableRow>
            ) : (
              resources.map((r) => (
                <TableRow
                  key={r.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => formDialog.openEdit(r)}
                >
                  <TableCell className="font-medium">{getResourceBadge(r.kind)}</TableCell>
                  <TableCell className="font-medium">{r.code}</TableCell>
                  <TableCell>{r.description}</TableCell>
                  <TableCell>{r.assignedArea || 'N/A'}</TableCell>
                  <TableCell>{r.setupTimeMinutes}</TableCell>
                  <TableCell>
                    <div className="text-xs text-muted-foreground">
                      {r.requiredQualificationCodes.length > 0 ? r.requiredQualificationCodes.join(' • ') : 'N/A'}
                    </div>
                  </TableCell>
                  <TableCell>{r.operationalCapacity || 'N/A'}</TableCell>
                  <TableCell>{getStatusBadge(r.status)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          disabled={changeStatusMutation.isPending}
                        >
                          <span className="sr-only">Open menu</span>
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()} className="bg-white">
                        <DropdownMenuLabel>Change Status</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={(e) => handleStatusChange(r.id, 'Active', e)}
                          disabled={r.status === 'Active'}
                        >
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-green-500" />
                            Active
                          </div>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => handleStatusChange(r.id, 'Inactive', e)}
                          disabled={r.status === 'Inactive'}
                        >
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-red-500" />
                            Inactive
                          </div>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => handleStatusChange(r.id, 'UnderMaintenance', e)}
                          disabled={r.status === 'UnderMaintenance'}
                        >
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-yellow-500" />
                            Under Maintenance
                          </div>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <ResourceFormDialog
        open={formDialog.open}
        onOpenChange={formDialog.setOpen}
        resource={formDialog.selectedEntity}
      />
    </div>
  );
}