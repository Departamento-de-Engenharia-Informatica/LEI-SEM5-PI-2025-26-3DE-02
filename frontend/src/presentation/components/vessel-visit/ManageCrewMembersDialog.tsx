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
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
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
        title: t('vesselVisit.dialogs.crewManagement.toast.missingInfo'),
        description: t('vesselVisit.dialogs.crewManagement.toast.fillFields'),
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
        title: t('vesselVisit.dialogs.crewManagement.toast.added'),
        description: t('vesselVisit.dialogs.crewManagement.toast.addedDesc', { name: newMember.name }),
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });

      onOpenChange(false);
    } catch (error: any) {
      let message = t('vesselVisit.dialogs.crewManagement.toast.failedToAdd');
      if (error?.response?.data?.message) message = error.response.data.message;
      else if (error?.response?.data?.detail) message = error.response.data.detail;
      else if (error?.response?.data?.errors)
        message = Object.values(error.response.data.errors).join(', ');
      else if (error?.message) message = error.message;

      toast({
        title: t('vesselVisit.dialogs.crewManagement.toast.error'),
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
          <DialogTitle>{t('vesselVisit.dialogs.crewManagement.title')}</DialogTitle>
          <DialogDescription>
            {t('vesselVisit.dialogs.crewManagement.description', { imo: displayImo(vesselVisit.imoNumber) })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-3 rounded-lg border p-4">
            <h4 className="text-sm font-medium">{t('vesselVisit.dialogs.crewManagement.newMember')}</h4>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="name">{t('vesselVisit.dialogs.crewManagement.fields.name')}</Label>
                <Input
                  id="name"
                  placeholder={t('vesselVisit.dialogs.crewManagement.fields.namePlaceholder')}
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <Label htmlFor="citizenID">{t('vesselVisit.dialogs.crewManagement.fields.citizenID')}</Label>
                <Input
                  id="citizenID"
                  placeholder={t('vesselVisit.dialogs.crewManagement.fields.citizenIDPlaceholder')}
                  value={newMember.citizenID}
                  onChange={(e) => setNewMember({ ...newMember, citizenID: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <Label htmlFor="nationality">{t('vesselVisit.dialogs.crewManagement.fields.nationality')}</Label>
                <Input
                  id="nationality"
                  placeholder={t('vesselVisit.dialogs.crewManagement.fields.nationalityPlaceholder')}
                  value={newMember.nationality}
                  onChange={(e) => setNewMember({ ...newMember, nationality: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">{t('vesselVisit.dialogs.crewManagement.currentMembers')}</h4>
            <div className="max-h-[200px] overflow-y-auto space-y-2">
              {vesselVisit.crewMembers.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('vesselVisit.dialogs.crewManagement.noMembers')}</p>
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
              {t('vesselVisit.dialogs.crewManagement.close')}
            </Button>
            <Button
              type="button"
              onClick={handleAddCrewMember}
              disabled={isSubmitting}
              className="gap-2"
            >
              {isSubmitting ? <LoadingSpinner /> : <Plus className="h-4 w-4" />}
              {t('vesselVisit.dialogs.crewManagement.addButton')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
