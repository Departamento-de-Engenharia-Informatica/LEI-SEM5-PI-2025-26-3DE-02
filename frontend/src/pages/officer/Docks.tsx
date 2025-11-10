import React, { useState } from 'react';
import { Dock, dockService } from '@/services/dockService';
import { useQuery } from '@tanstack/react-query';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Search, Ship } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DockFormDialog } from '@/components/forms/DockForm';

export default function Docks() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDock, setSelectedDock] = useState<Dock | null>(null);
  const [open, setOpen] = useState(false);

  const { data: docks = [], isLoading, isError, } = useQuery({
    queryKey: ['docks'],
    queryFn: () => dockService.getAll(),
  });

  const handleEdit = (d: Dock) => {
    setSelectedDock(d);
    setOpen(true);
  };

  const handleAdd = () => {
    setSelectedDock(null);
    setOpen(true);
  }

  const filteredDocks = docks.filter(
    d =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading docks..." />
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
          <h1 className="text-3xl font-bold tracking-tight">Dock Management</h1>
          <p className="text-muted-foreground mt-1">
            Monitor and manage all docks operations
          </p>
        </div>
      </div>

      <Card className="shadow-enterprise">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ship className="h-5 w-5 text-primary"/>
            Docks Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
              <Input
                placeholder="Search by name, vessel type, and location..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button className="gap-2 bg-blue-600 text-white hover:bg-primary/90" onClick={handleAdd}>
              <Plus className="h-4 w-4"/>
              Register Dock
            </Button>
          </div>

          <div className="table-wrapper">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Id</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Coordinates</TableHead>
                    <TableHead>Length (m)</TableHead>
                    <TableHead>Depth (m)</TableHead>
                    <TableHead>Max Draft (m)</TableHead>
                    <TableHead>Number of STS Cranes</TableHead>
                    <TableHead>Allowed Vessel Types</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocks.map(d => (
                    <TableRow
                      key={d.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleEdit(d)}
                    >
                      <TableCell className="font-medium">{d.id}</TableCell>
                      <TableCell className="font-medium">{d.name}</TableCell>
                      <TableCell>{d.terminal}, {d.berth}</TableCell>
                      <TableCell>{d.x}, {d.y}, {d.z}</TableCell>
                      <TableCell>{d.length}</TableCell>
                      <TableCell>{d.depth}</TableCell>
                      <TableCell>{d.maxDraft}</TableCell>
                      <TableCell>{d.numberOfSTSCranes}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {Array.isArray(d.allowedVesselTypes) ? d.allowedVesselTypes.join(', ') : ''}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
      <DockFormDialog
        open={open}
        onOpenChange={setOpen}
        dock={selectedDock}
      />
    </div>
  );
}
