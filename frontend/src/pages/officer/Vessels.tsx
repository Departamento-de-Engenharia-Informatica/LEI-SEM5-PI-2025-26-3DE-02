import React, {useState} from 'react'
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {Plus, Search, Ship} from "lucide-react";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import {VesselRecordFormDialog} from "@/components/forms/VesselRecordForm";
import {VesselRecord, vesselRecordService} from "@/services/vesselRecordService";
import {useQuery} from "@tanstack/react-query";
import {LoadingSpinner} from "@/components/ui/loading-spinner";

export default function Vessels() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVesselRecord, setSelectedVesselRecord] = useState<VesselRecord | null>(null);
  const [open, setOpen] = useState(false);

  const { data: vesselRecords = [], isLoading, isError } = useQuery({
    queryKey: ["vesselRecords"],
    queryFn: () => vesselRecordService.getAll(),
  });

  const handleEdit = (v: VesselRecord) => {
    setSelectedVesselRecord(v);
    setOpen(true);
  };

  const handleAdd = () => {
    setSelectedVesselRecord(null);
    setOpen(true);
  };

  const filteredVessels = vesselRecords.filter(
    v =>
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.vesselOperator?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (v.imoNumber?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoadingSpinner text="Loading vessel records..." />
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
          <h1 className="text-3xl font-bold tracking-tight">Vessel Record Management</h1>
          <p className="text-muted-foreground mt-1">
            Monitor and manage all vessel records operations
          </p>
        </div>
      </div>

      <Card className="shadow-enterprise">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ship className="h-5 w-5 text-primary"/>
            Vessel Records Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
              <Input
                placeholder="Search by IMO number, name, or operator..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button className="gap-2 bg-blue-600 text-white hover:bg-primary/90" onClick={handleAdd}>
              <Plus className="h-4 w-4"/>
              Register Vessel Type
            </Button>
          </div>

          <div className="table-wrapper">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>IMO Number</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Vessel Owner</TableHead>
                    <TableHead>Vessel Operator</TableHead>
                    <TableHead>Length (m)</TableHead>
                    <TableHead>Beam (m)</TableHead>
                    <TableHead>Draft (m)</TableHead>
                    <TableHead>Vessel Type</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredVessels.map(v => (
                    <TableRow
                      key={v.imoNumber}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleEdit(v)}
                    >
                      <TableCell className="font-medium">{v.imoNumber}</TableCell>
                      <TableCell className="font-medium">{v.name}</TableCell>
                      <TableCell className="text-muted-foreground">{v.vesselOwner}</TableCell>
                      <TableCell className="text-muted-foreground">{v.vesselOperator}</TableCell>
                      <TableCell>{v.length}</TableCell>
                      <TableCell>{v.beam}</TableCell>
                      <TableCell>{v.draft}</TableCell>
                      <TableCell className="text-muted-foreground">{
                        v.vesselType ? v.vesselType.name : "N/A"
                      }</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
      <VesselRecordFormDialog
        open={open}
        onOpenChange={setOpen}
        vesselRecord={selectedVesselRecord}
      />
    </div>
  );
}