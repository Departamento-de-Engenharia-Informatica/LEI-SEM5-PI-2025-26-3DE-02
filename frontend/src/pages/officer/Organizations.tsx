import { useState } from 'react';
import { Organization, organizationService } from '@/services/organizationService';
import { useQuery } from '@tanstack/react-query';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Search, User, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { OrganizationFormDialog } from '@/components/forms/OrganizationForm';
import { ManageRepresentativesDialog } from '@/components/forms/ManageRepresentativesDialog';

export default function Organizations() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrganization, setSelectedOrganization] = useState<Organization | null>(null);
  const [openForm, setOpenForm] = useState(false);
  const [openManageReps, setOpenManageReps] = useState(false);

  const { data: organizations = [], isLoading, isError, } = useQuery({
    queryKey: ["organizations"],
    queryFn: () => organizationService.getAll(),
  });

  const handleEdit = (o: Organization) => {
    setSelectedOrganization(o);
    setOpenForm(true);
  };

  const handleAdd = () => {
    setSelectedOrganization(null);
    setOpenForm(true);
  };

  const handleManageReps = (o: Organization, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent row click
    setSelectedOrganization(o);
    setOpenManageReps(true);
  };

  const filteredOrganizations = organizations.filter(
    (o) =>
      o.alternativeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.legalName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.id.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading organizations..." />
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Organization Management</h1>
          <p className="text-muted-foreground mt-1">
            Monitor and manage all organizations operations
          </p>
        </div>
      </div>

      <Card className="shadow-enterprise">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Organizations Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by id, legal and alternative name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button
              className="gap-2 bg-blue-600 text-white hover:bg-primary/90"
              onClick={handleAdd}
            >
              <Plus className="h-4 w-4" />
              Register Organization
            </Button>
          </div>

          <div className="table-wrapper">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Id</TableHead>
                    <TableHead>Legal Name</TableHead>
                    <TableHead>Alternative Name</TableHead>
                    <TableHead>Tax Number</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Representatives</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrganizations.map((o) => (
                    <TableRow
                      key={o.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleEdit(o)}
                    >
                      <TableCell className="font-medium">{o.id}</TableCell>
                      <TableCell className="font-medium">{o.legalName}</TableCell>
                      <TableCell>{o.alternativeName}</TableCell>
                      <TableCell>{o.taxNumber}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{o.city}, {o.country}</div>
                          <div className="text-muted-foreground text-xs">{o.street}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge
                            className="gap-2 px-2 py-1 text-base font-semibold bg-blue-200 text-blue-900 hover:bg-blue-300 rounded-lg cursor-pointer"
                            onClick={(e) => handleManageReps(o, e)}
                          >
                            <Users className="h-3 w-3" />
                            {o.representatives!.length} reps
                          </Badge>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dialog for creating/editing organization */}
      <OrganizationFormDialog
        open={openForm}
        onOpenChange={setOpenForm}
        organization={selectedOrganization}
      />

      {/* Dialog for managing representatives */}
      {selectedOrganization && (
        <ManageRepresentativesDialog
          open={openManageReps}
          onOpenChange={setOpenManageReps}
          organization={selectedOrganization}
        />
      )}
    </div>
  );
}