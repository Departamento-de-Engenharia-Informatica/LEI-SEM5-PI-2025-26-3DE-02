import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Ship, Search, Plus } from "lucide-react";
import { VesselTypeFormDialog } from "@/components/forms/VesselTypeForm";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { vesselTypeService, VesselType } from "@/services/vesselTypeService";
import {LoadingSpinner} from "@/components/ui/loading-spinner";

export default function VesselTypes() {
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedVesselType, setSelectedVesselType] = useState<VesselType | null>(null);
    const [open, setOpen] = useState(false);

    const { data: vesselTypes = [], isLoading, isError } = useQuery({
        queryKey: ["vesselTypes"],
        queryFn: () => vesselTypeService.getAll(),
    });

    const handleEdit = (v: VesselType) => {
        setSelectedVesselType(v);
        setOpen(true);
    };

    const handleAdd = () => {
        setSelectedVesselType(null);
        setOpen(true);
    };

    const filteredVessels = vesselTypes.filter(
        v =>
            v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (v.description?.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center">
                <LoadingSpinner text="Loading vessel types..." />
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
                    <h1 className="text-3xl font-bold tracking-tight">Vessel Type Management</h1>
                    <p className="text-muted-foreground mt-1">
                        Monitor and manage all vessel type operations
                    </p>
                </div>
            </div>

            <Card className="shadow-enterprise">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Ship className="h-5 w-5 text-primary" />
                        Vessel Types Overview
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-3 mb-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search by name or description..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                        <Button className="gap-2 bg-blue-600 text-white hover:bg-primary/90"
                                onClick={handleAdd}>
                            <Plus className="h-4 w-4" />
                            Register Vessel Type
                        </Button>
                    </div>

                    <div className="table-wrapper">
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Id</TableHead>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Description</TableHead>
                                        <TableHead>Capacity (TEU)</TableHead>
                                        <TableHead>Length (m)</TableHead>
                                        <TableHead>Beam (m)</TableHead>
                                        <TableHead>Draft (m)</TableHead>
                                        <TableHead>Configuration</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredVessels.map(v => (
                                        <TableRow
                                            key={v.id}
                                            className="cursor-pointer hover:bg-muted/50"
                                            onClick={() => handleEdit(v)}
                                        >
                                            <TableCell className="font-medium">{v.id}</TableCell>
                                            <TableCell className="font-medium">{v.name}</TableCell>
                                            <TableCell className="text-muted-foreground">{v.description}</TableCell>
                                            <TableCell>{v.capacity.toLocaleString()}</TableCell>
                                            <TableCell>{v.length}</TableCell>
                                            <TableCell>{v.beam}</TableCell>
                                            <TableCell>{v.draft}</TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {v.maxNumberOfBays}×{v.maxNumberOfRows}×{v.maxNumberOfTiers}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                </CardContent>
            </Card>
            <VesselTypeFormDialog
                open={open}
                onOpenChange={setOpen}
                vesselType={selectedVesselType}
            />
        </div>
    );
}