import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/presentation/components/ui/dialog';
import { Button } from '@/presentation/components/ui/button';
import { LoadingSpinner } from '@/presentation/components/ui/loading-spinner';
import { useState, useMemo } from 'react';
import { toast } from '@/presentation/hooks/use-toast';
import { CheckCircle, XCircle } from 'lucide-react';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer';
import { Label } from '@/presentation/components/ui/label';
import { Textarea } from '@/presentation/components/ui/textarea';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { staffMemberContainer } from '@/infrastructure/staff-member/di/staffMemberContainer';
import { FormComboboxField } from '@/presentation/components/shared/FormComboboxField';
import { Form } from '@/presentation/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

interface VesselVisitDecisionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vesselVisit: VesselVisit;
}

const approveSchema = z.object({
  dockId: z.number().positive('Dock is required'),
  officerId: z.number().positive('Officer is required'),
});

const rejectSchema = z.object({
  rejectionReason: z.string().min(10, 'Rejection reason must be at least 10 characters'),
  officerId: z.number().positive('Officer is required'),
});

type ApproveFormData = z.infer<typeof approveSchema>;
type RejectFormData = z.infer<typeof rejectSchema>;

export function VesselVisitDecisionDialog({
  open,
  onOpenChange,
  vesselVisit,
}: VesselVisitDecisionDialogProps) {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);

  const approveForm = useForm<ApproveFormData>({
    resolver: zodResolver(approveSchema),
    defaultValues: {
      dockId: 0,
      officerId: 0,
    },
  });

  const rejectForm = useForm<RejectFormData>({
    resolver: zodResolver(rejectSchema),
    defaultValues: {
      rejectionReason: '',
      officerId: 0,
    },
  });

  const { data: docks = [], isLoading: isLoadingDocks } = useQuery({
    queryKey: ['docks'],
    queryFn: () => dockContainer.getAllDocksUseCase().execute(),
    enabled: open,
  });

  const { data: staffMembers = [], isLoading: isLoadingStaff } = useQuery({
    queryKey: ['staffMembers'],
    queryFn: () => staffMemberContainer.getAllStaffMembersUseCase().execute(),
    enabled: open,
  });

  const dockOptions = useMemo(
    () =>
      docks
        .filter((dock) => dock.id !== undefined)
        .map((dock) => ({
          value: dock.id!,
          label: `${dock.name} (Terminal: ${dock.terminal}, Berth: ${dock.berth})`,
          searchTerms: [String(dock.id), dock.name, dock.terminal, dock.berth].filter(Boolean),
        })),
    [docks],
  );

  const officerOptions = useMemo(
    () =>
      staffMembers
        .filter((staff) => staff.id !== undefined)
        .map((staff) => ({
          value: staff.id!,
          label: `${staff.shortName}`,
          searchTerms: [String(staff.id), staff.shortName, staff.email].filter(Boolean),
        })),
    [staffMembers],
  );

  const handleApprove = async (data: ApproveFormData) => {
    setIsSubmitting(true);
    try {
      const approveUseCase = vesselVisitContainer.approveVesselVisitUseCase();
      await approveUseCase.execute(vesselVisit.id, {
        dockId: data.dockId,
        officerId: data.officerId,
      });

      // Close dialog and reset state before invalidating queries
      handleClose();

      // Invalidate queries to refresh the list
      await queryClient.invalidateQueries({ queryKey: ['vesselVisits'] });

      toast({
        title: '✅ Vessel visit approved',
        description: `Vessel visit ${vesselVisit.imoNumber} has been approved.`,
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });
    } catch (error: any) {
      let message = 'Failed to approve vessel visit.';
      if (error?.response?.data?.message) message = error.response.data.message;
      else if (error?.response?.data?.detail) message = error.response.data.detail;
      else if (error?.response?.data?.errors)
        message = Object.values(error.response.data.errors).join(', ');
      else if (error?.message) message = error.message;

      toast({
        title: '❌ Error',
        description: message,
        variant: 'destructive',
        duration: 5000,
      });
      setIsSubmitting(false);
    }
  };

  const handleReject = async (data: RejectFormData) => {
    setIsSubmitting(true);
    try {
      const rejectUseCase = vesselVisitContainer.rejectVesselVisitUseCase();
      await rejectUseCase.execute(vesselVisit.id, {
        rejectionReason: data.rejectionReason,
        officerId: data.officerId,
      });

      // Close dialog and reset state before invalidating queries
      handleClose();

      // Invalidate queries to refresh the list
      await queryClient.invalidateQueries({ queryKey: ['vesselVisits'] });

      toast({
        title: '✅ Vessel visit rejected',
        description: `Vessel visit ${vesselVisit.imoNumber} has been rejected.`,
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });
    } catch (error: any) {
      let message = 'Failed to reject vessel visit.';
      if (error?.response?.data?.message) message = error.response.data.message;
      else if (error?.response?.data?.detail) message = error.response.data.detail;
      else if (error?.response?.data?.errors)
        message = Object.values(error.response.data.errors).join(', ');
      else if (error?.message) message = error.message;

      toast({
        title: '❌ Error',
        description: message,
        variant: 'destructive',
        duration: 5000,
      });
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setAction(null);
    setIsSubmitting(false);
    approveForm.reset();
    rejectForm.reset();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-xl bg-white p-4 rounded-xl shadow-2xl">
        <DialogHeader>
          <DialogTitle>Review Vessel Visit</DialogTitle>
          <DialogDescription>
            Approve or reject vessel visit {vesselVisit.imoNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border p-4 bg-muted/30">
            <h4 className="text-sm font-medium mb-2">Vessel Visit Details</h4>
            <div className="space-y-1 text-sm">
              <div>
                <span className="font-medium">IMO:</span> {vesselVisit.imoNumber}
              </div>
              <div>
                <span className="font-medium">Arrival:</span>{' '}
                {new Date(vesselVisit.estimatedArrival).toLocaleString()}
              </div>
              <div>
                <span className="font-medium">Departure:</span>{' '}
                {new Date(vesselVisit.estimatedDeparture).toLocaleString()}
              </div>
              <div>
                <span className="font-medium">Crew Members:</span>
                {vesselVisit.crewMembers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No crew members yet</p>
                ) : (
                  vesselVisit.crewMembers.map((member, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 border rounded"
                    >
                      <div className="text-sm">
                        <div className="font-medium">{member.name}</div>
                        <div className="text-muted-foreground">
                          {member.nationality} - {member.citizenID}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div>
                <span className="font-medium">Cargo Manifests:</span>
                <div className="space-y-2">
                  {vesselVisit.cargoManifests.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No manifests yet</p>
                  ) : (
                    vesselVisit.cargoManifests.map((manifest) => (
                      <div
                        key={manifest.id}
                        className="flex items-center justify-between p-3 border rounded"
                      >
                        <div className="text-sm">
                          <div className="font-medium">{manifest.manifestType}</div>
                          <div className="text-muted-foreground">
                            {manifest.containers.length} container(s)
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {action === null && (
            <div className="flex gap-3">
              <Button
                type="button"
                onClick={() => setAction('approve')}
                disabled={isSubmitting}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="mr-2 h-4 w-4" />
                Approve
              </Button>
              <Button
                type="button"
                onClick={() => setAction('reject')}
                disabled={isSubmitting}
                variant="destructive"
                className="flex-1"
              >
                <XCircle className="mr-2 h-4 w-4" />
                Reject
              </Button>
            </div>
          )}

          {action === 'approve' && (
            <Form {...approveForm}>
              <form onSubmit={approveForm.handleSubmit(handleApprove)} className="space-y-4">
                <div className="space-y-2">
                  <Label>Assign Dock</Label>
                  <FormComboboxField
                    control={approveForm.control}
                    name="dockId"
                    label=""
                    required
                    options={dockOptions}
                    placeholder="Select a Dock"
                    searchPlaceholder="Search by name or location..."
                    isLoading={isLoadingDocks}
                    loadingText="Loading docks..."
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Reviewing Officer</Label>
                  <FormComboboxField
                    control={approveForm.control}
                    name="officerId"
                    label=""
                    required
                    options={officerOptions}
                    placeholder="Select an Officer"
                    searchPlaceholder="Search by name or email..."
                    isLoading={isLoadingStaff}
                    loadingText="Loading staff members..."
                    disabled={isSubmitting}
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAction(null)}
                    disabled={isSubmitting}
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    {isSubmitting ? <LoadingSpinner /> : 'Confirm Approval'}
                  </Button>
                </div>
              </form>
            </Form>
          )}

          {action === 'reject' && (
            <Form {...rejectForm}>
              <form onSubmit={rejectForm.handleSubmit(handleReject)} className="space-y-4">
                <div className="space-y-2">
                  <Label>Reviewing Officer</Label>
                  <FormComboboxField
                    control={rejectForm.control}
                    name="officerId"
                    label=""
                    required
                    options={officerOptions}
                    placeholder="Select an Officer"
                    searchPlaceholder="Search by name or email..."
                    isLoading={isLoadingStaff}
                    loadingText="Loading staff members..."
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rejectionReason">Rejection Reason</Label>
                  <Textarea
                    id="rejectionReason"
                    placeholder="Provide a detailed reason for rejection (minimum 10 characters)..."
                    {...rejectForm.register('rejectionReason')}
                    disabled={isSubmitting}
                    rows={4}
                  />
                  {rejectForm.formState.errors.rejectionReason && (
                    <p className="text-sm text-destructive">
                      {rejectForm.formState.errors.rejectionReason.message}
                    </p>
                  )}
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAction(null)}
                    disabled={isSubmitting}
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    variant="destructive"
                    className="flex-1"
                  >
                    {isSubmitting ? <LoadingSpinner /> : 'Confirm Rejection'}
                  </Button>
                </div>
              </form>
            </Form>
          )}

          {action === null && (
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
                Close
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
