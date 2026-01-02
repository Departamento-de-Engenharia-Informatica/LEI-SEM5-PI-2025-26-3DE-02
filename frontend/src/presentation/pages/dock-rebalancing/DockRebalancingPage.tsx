import React, { useState } from 'react';
import { useDockRebalancing } from '@/presentation/hooks/dock-rebalancing/useDockRebalancing';
import { DockAllocationTable } from '@/presentation/components/dock-rebalancing/DockAllocationTable';
import { MetricsComparison } from '@/presentation/components/dock-rebalancing/MetricsComparison';
import { ReassignmentsList } from '@/presentation/components/dock-rebalancing/ReassignmentsList';
import { Button } from '@/presentation/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import { Label } from '@/presentation/components/ui/label';
import { Textarea } from '@/presentation/components/ui/textarea';
import { Alert, AlertDescription } from '@/presentation/components/ui/alert';
import { Loader2, RefreshCw, CheckCircle } from 'lucide-react';
import { useToast } from '@/presentation/hooks/use-toast';

export const DockRebalancingPage: React.FC = () => {
  const { loading, error, proposal, getProposal, applyRebalancing, clearProposal } = useDockRebalancing();
  const { toast } = useToast();
  const [date, setDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [reason, setReason] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const handleGetProposal = async () => {
    try {
      await getProposal({ date });
      toast({
        title: 'Proposal generated',
        description: 'Dock rebalancing proposal has been calculated.',
      });
    } catch (err) {
      toast({
        title: 'Error',
        description: error || 'Failed to generate proposal',
        variant: 'destructive',
      });
    }
  };

  const handleApply = async () => {
    if (!proposal || !reason.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please provide a reason for the rebalancing',
        variant: 'destructive',
      });
      return;
    }

    if (reason.trim().length < 10) {
      toast({
        title: 'Validation Error',
        description: 'Reason must be at least 10 characters',
        variant: 'destructive',
      });
      return;
    }

    setShowConfirmDialog(true);
  };

  const confirmApply = async () => {
    if (!proposal) return;

    try {
      await applyRebalancing({
        reassignments: proposal.reassignments,
        reason: reason.trim(),
      });

      toast({
        title: 'Rebalancing Applied',
        description: `Successfully rebalanced ${proposal.reassignments.filter(r => r.originalDockId !== r.newDockId).length} vessel(s)`,
      });

      setShowConfirmDialog(false);
      setReason('');
      setDate(new Date().toISOString().split('T')[0]);
    } catch (err) {
      toast({
        title: 'Error',
        description: error || 'Failed to apply rebalancing',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dock Rebalancing</h1>
        <p className="text-gray-600">
          Optimize the distribution of approved vessel visit notifications across available docks
        </p>
      </div>

      {/* Input Section */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Select Date</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={loading}
              />
            </div>
            <Button onClick={handleGetProposal} disabled={loading || !date}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Get Rebalancing Proposal
                </>
              )}
            </Button>
            {proposal && (
              <Button onClick={clearProposal} variant="outline" disabled={loading}>
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && !loading && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Results Display */}
      {proposal && !loading && (
        <div className="space-y-6">
          {/* Metrics Comparison */}
          <MetricsComparison
            originalMetrics={proposal.originalMetrics}
            proposedMetrics={proposal.proposedMetrics}
            improvementPercentage={proposal.improvementPercentage}
          />

          {/* Dock Allocations Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DockAllocationTable allocations={proposal.originalAllocations} title="Current Allocation" />
            <DockAllocationTable allocations={proposal.proposedAllocations} title="Proposed Allocation" />
          </div>

          {/* Reassignments */}
          <ReassignmentsList reassignments={proposal.reassignments} />

          {/* Apply Section */}
          {proposal.reassignments.filter(r => r.originalDockId !== r.newDockId).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Apply Rebalancing</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="reason">Reason for Rebalancing *</Label>
                    <Textarea
                      id="reason"
                      placeholder="Enter a detailed reason for this rebalancing operation (minimum 10 characters)..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={3}
                      disabled={loading}
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      {reason.length}/10 characters minimum
                    </p>
                  </div>
                  <Button onClick={handleApply} disabled={loading || reason.trim().length < 10} className="w-full">
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Apply Rebalancing
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Confirmation Dialog */}
      {showConfirmDialog && proposal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Confirm Rebalancing</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-4">
                This will reassign{' '}
                <strong>{proposal.reassignments.filter(r => r.originalDockId !== r.newDockId).length}</strong>{' '}
                vessel(s) to different docks. This action will be logged with your officer ID and timestamp.
              </p>
              <p className="mb-6 text-sm text-gray-600">Are you sure you want to proceed?</p>
              <div className="flex gap-3">
                <Button onClick={() => setShowConfirmDialog(false)} variant="outline" className="flex-1" disabled={loading}>
                  Cancel
                </Button>
                <Button onClick={confirmApply} className="flex-1" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Applying...
                    </>
                  ) : (
                    'Confirm'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default DockRebalancingPage;

