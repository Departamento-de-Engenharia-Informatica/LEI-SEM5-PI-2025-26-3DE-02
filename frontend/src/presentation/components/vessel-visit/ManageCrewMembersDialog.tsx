import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/presentation/components/ui/dialog';
import { Button } from '@/presentation/components/ui/button';
import { LoadingSpinner } from '@/presentation/components/ui/loading-spinner';
import { useState } from 'react';
import { toast } from '@/presentation/hooks/use-toast';
import { displayImo } from '@/presentation/utils/format';
import { Plus } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer';
import { Input } from '@/presentation/components/ui/input';
import { Label } from '@/presentation/components/ui/label';

interface ManageCrewMembersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vesselVisit: VesselVisit;
}

interface CrewMemberForm {
  name: string;
  citizenID: string;
  nationality: string;
}

export function ManageCrewMembersDialog({
  open,
  onOpenChange,
  vesselVisit,
}: ManageCrewMembersDialogProps) {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newMember, setNewMember] = useState<CrewMemberForm>({
    name: '',
    citizenID: '',
    nationality: '',
  });

  const handleAddCrewMember = async () => {
    if (!newMember.name.trim() || !newMember.citizenID.trim() || !newMember.nationality.trim()) {
      return toast({
        title: 'Missing Information',
        description: 'Please fill in all crew member fields.',
        variant: 'destructive',
      });
    }

    setIsSubmitting(true);
    try {
      const addCrewMembersUseCase = vesselVisitContainer.addCrewMembersUseCase();
      await addCrewMembersUseCase.execute(vesselVisit.id, [newMember]);

      setNewMember({ name: '', citizenID: '', nationality: '' });
      await queryClient.invalidateQueries({ queryKey: ['vesselVisits'] });

      toast({
        title: '✅ Crew member added',
        description: `${newMember.name} added successfully.`,
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });

      onOpenChange(false);
    } catch (error: any) {
      let message = 'Failed to add crew member.';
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
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-white p-4 rounded-xl shadow-2xl">
        <DialogHeader>
          <DialogTitle>Add Crew Members</DialogTitle>
          <DialogDescription>
            Add crew members to vessel visit {displayImo(vesselVisit.imoNumber)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-3 rounded-lg border p-4">
            <h4 className="text-sm font-medium">New Crew Member</h4>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="John Doe"
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <Label htmlFor="citizenID">Citizen ID</Label>
                <Input
                  id="citizenID"
                  placeholder="ABC123456"
                  value={newMember.citizenID}
                  onChange={(e) => setNewMember({ ...newMember, citizenID: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <Label htmlFor="nationality">Nationality</Label>
                <Input
                  id="nationality"
                  placeholder="USA"
                  value={newMember.nationality}
                  onChange={(e) => setNewMember({ ...newMember, nationality: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">Current Crew Members</h4>
            <div className="max-h-[200px] overflow-y-auto space-y-2">
              {vesselVisit.crewMembers.length === 0 ? (
                <p className="text-sm text-muted-foreground">No crew members yet</p>
              ) : (
                vesselVisit.crewMembers.map((member, index) => (
                  <div key={index} className="flex items-center justify-between p-2 border rounded">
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
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Close
            </Button>
            <Button
              type="button"
              onClick={handleAddCrewMember}
              disabled={isSubmitting}
              className="gap-2"
            >
              {isSubmitting ? <LoadingSpinner /> : <Plus className="h-4 w-4" />}
              Add Member
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
