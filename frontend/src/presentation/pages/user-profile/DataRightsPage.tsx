import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataRightsService, DataRequestDto } from '@/services/dataRightsService';
import { Button } from '@/presentation/components/ui/button';
import { Input } from '@/presentation/components/ui/input';
import { Label } from '@/presentation/components/ui/label';
import { Textarea } from '@/presentation/components/ui/textarea';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/presentation/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/presentation/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/presentation/components/ui/tabs';
import { useToast } from '@/presentation/hooks/use-toast';
import { Loader2, Download, Eraser, PenLine } from 'lucide-react';

const DataRightsPage: React.FC = () => {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState<DataRequestDto[]>([]);
    const [rectifyDetails, setRectifyDetails] = useState('');
    const [deleteDetails, setDeleteDetails] = useState('');

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        try {
            const data = await DataRightsService.getRequestHistory();
            setHistory(data);
        } catch (error) {
            console.error('Failed to load history', error);
        }
    };

    const handleDownload = async () => {
        setLoading(true);
        try {
            await DataRightsService.downloadUserData();
            toast({
                title: "Success",
                description: "Your data has been downloaded.",
            });
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to download data.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleRectification = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!rectifyDetails.trim()) return;

        setLoading(true);
        try {
            await DataRightsService.requestRectification(rectifyDetails);
            toast({
                title: "Request Submitted",
                description: "Your rectification request has been submitted.",
            });
            setRectifyDetails('');
            loadHistory();
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to submit request.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleDeletion = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!deleteDetails.trim()) return;

        if (!confirm("Are you sure you want to request data deletion? This action cannot be undone.")) {
            return;
        }

        setLoading(true);
        try {
            await DataRightsService.requestDeletion(deleteDetails);
            toast({
                title: "Request Submitted",
                description: "Your deletion request has been submitted.",
            });
            setDeleteDetails('');
            loadHistory();
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to submit request.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container mx-auto p-6 space-y-8">
            <h1 className="text-3xl font-bold tracking-tight">GDPR Data Rights</h1>
            <p className="text-muted-foreground">
                Manage your personal data, request corrections, or download a copy of your information.
            </p>

            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Download className="h-5 w-5" />
                            Download My Data
                        </CardTitle>
                        <CardDescription>
                            Download a copy of all your personal data stored in our system in JSON format.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={handleDownload} disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Request Data Copy
                        </Button>
                    </CardContent>
                </Card>

                <Tabs defaultValue="rectify" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="rectify">Request Rectification</TabsTrigger>
                        <TabsTrigger value="delete">Request Deletion</TabsTrigger>
                    </TabsList>

                    <TabsContent value="rectify">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <PenLine className="h-5 w-5" />
                                    Correct My Data
                                </CardTitle>
                                <CardDescription>
                                    If you noticed any incorrect information, please describe what needs to be corrected.
                                </CardDescription>
                            </CardHeader>
                            <form onSubmit={handleRectification}>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="rectify-details">Details</Label>
                                        <Textarea
                                            id="rectify-details"
                                            placeholder="e.g., My phone number has changed to..."
                                            value={rectifyDetails}
                                            onChange={(e) => setRectifyDetails(e.target.value)}
                                            required
                                        />
                                    </div>
                                </CardContent>
                                <CardFooter>
                                    <Button type="submit" disabled={loading || !rectifyDetails.trim()}>
                                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Submit Request
                                    </Button>
                                </CardFooter>
                            </form>
                        </Card>
                    </TabsContent>

                    <TabsContent value="delete">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-red-600 flex items-center gap-2">
                                    <Eraser className="h-5 w-5" />
                                    Delete My Data
                                </CardTitle>
                                <CardDescription>
                                    Request deletion of your personal data. This request will be reviewed by an administrator.
                                </CardDescription>
                            </CardHeader>
                            <form onSubmit={handleDeletion}>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="delete-details">Reason (Optional)</Label>
                                        <Textarea
                                            id="delete-details"
                                            placeholder="Please tell us why you want to delete your data..."
                                            value={deleteDetails}
                                            onChange={(e) => setDeleteDetails(e.target.value)}
                                        />
                                    </div>
                                </CardContent>
                                <CardFooter>
                                    <Button type="submit" variant="destructive" disabled={loading || !deleteDetails.trim()}>
                                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Submit Deletion Request
                                    </Button>
                                </CardFooter>
                            </form>
                        </Card>
                    </TabsContent>
                </Tabs>

                <Card>
                    <CardHeader>
                        <CardTitle>Request History</CardTitle>
                        <CardDescription>
                            Track the status of your data rights requests.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {history.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No requests found.</p>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Details</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {history.map((req) => (
                                        <TableRow key={req.id}>
                                            <TableCell className="font-medium">{req.type}</TableCell>
                                            <TableCell>
                                                <span className={`px-2 py-1 rounded text-xs font-semibold ${req.status === 'Completed' ? 'bg-green-100 text-green-800' :
                                                    req.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                                                        'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                    {req.status}
                                                </span>
                                            </TableCell>
                                            <TableCell>{new Date(req.requestedAt).toLocaleDateString()}</TableCell>
                                            <TableCell className="truncate max-w-[200px]" title={req.details}>
                                                {req.details}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default DataRightsPage;
