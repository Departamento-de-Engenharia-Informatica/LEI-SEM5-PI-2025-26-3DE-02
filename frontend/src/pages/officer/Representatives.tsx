import { useState } from 'react';
import { Representative, representativeService } from '@/services/representativeService';
import { useQuery } from '@tanstack/react-query';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Search, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from '@/components/ui/table';
import { RepresentativeFormDialog } from '@/components/forms/RepresentativeForm';
import { useToggleStatus } from '@/hooks/useToggleStatusMutation';

export default function Representatives() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRepresentative, setSelectedRepresentative] = useState<Representative | null>(null);
  const [open, setOpen] = useState(false);

  const { data: representatives = [], isLoading, isError, } = useQuery({
    queryKey: ["representatives"],
    queryFn: () => representativeService.getAll(),
  });

  const toggleStatus = useToggleStatus({
    queryKey: 'representatives',
    entityName: 'Representative',
    toggleFn: ({ citizenId, status }) =>
      status === 'Active'
        ? representativeService.deactivateRepresentative(citizenId)
        : representativeService.activateRepresentative(citizenId),
  });

  const handleEdit = (r: Representative) => {
    setSelectedRepresentative(r);
    setOpen(true);
  };

  const handleAdd = () => {
    setSelectedRepresentative(null);
    setOpen(true);
  };

  const filteredRepresentatives = representatives.filter(
    (r) =>
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.email.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading representatives..." />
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
          <h1 className="text-3xl font-bold tracking-tight">Representative Management</h1>
          <p className="text-muted-foreground mt-1">
            Monitor and manage all representatives operations
          </p>
        </div>
      </div>

      <Card className="shadow-enterprise">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Representatives Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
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
              Register Representative
            </Button>
          </div>

          <div className="table-wrapper">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Citizen Id</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Nationality</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone Number</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRepresentatives.map((r) => (
                    <TableRow
                      key={r.citizenId}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleEdit(r)}
                    >
                      <TableCell className="font-medium">{r.citizenId}</TableCell>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell>{r.nationality}</TableCell>
                      <TableCell>{r.email}</TableCell>
                      <TableCell>{r.phoneNumber}</TableCell>
                      <TableCell>{r.shippingAgentOrganization?.name || 'N/A'}</TableCell>
                      <TableCell>{r.status || 'N/A'}</TableCell>
                      <TableCell>
                        <Button
                          className="gap-2 px-2 py-1 text-base font-semibold bg-blue-200 text-blue-900 hover:bg-blue-300 rounded-lg"
                          variant={r.status === 'Active' ? 'destructive' : 'default'}
                          size="sm"
                          disabled={toggleStatus.isPending}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleStatus.mutate({ citizenId: r.citizenId, status: r.status });
                          }}
                        >
                          {r.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
      <RepresentativeFormDialog
        open={open}
        onOpenChange={setOpen}
        representative={selectedRepresentative}
      />
    </div>
  );
}
