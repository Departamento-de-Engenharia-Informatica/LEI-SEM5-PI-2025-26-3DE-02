import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/presentation/components/ui/dialog';
import { Button } from '@/presentation/components/ui/button';
import { LoadingSpinner } from '@/presentation/components/ui/loading-spinner';
import { useState } from 'react';
import { toast } from '@/presentation/hooks/use-toast';
import { displayImo } from '@/presentation/utils/format';
import { Plus, Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { VesselVisit, ManifestType, CargoType } from '@/domain/vessel-visit/entities/VesselVisit';
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer';
import { Input } from '@/presentation/components/ui/input';
import { Label } from '@/presentation/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/presentation/components/ui/select';

interface ManageCargoManifestsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vesselVisit: VesselVisit;
}

interface ContainerForm {
  containerID: string;
  cargoDescription: string;
  cargoType: CargoType;
  bay: number;
  row: number;
  tier: number;
}

export function ManageCargoManifestsDialog({
  open,
  onOpenChange,
  vesselVisit,
}: ManageCargoManifestsDialogProps) {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [manifestType, setManifestType] = useState<ManifestType>(ManifestType.Loading);
  const [containers, setContainers] = useState<ContainerForm[]>([{
    containerID: '',
    cargoDescription: '',
    cargoType: CargoType.General,
    bay: 1,
    row: 1,
    tier: 1,
  }]);

  const handleAddContainer = () => {
    setContainers([...containers, {
      containerID: '',
      cargoDescription: '',
      cargoType: CargoType.General,
      bay: 1,
      row: 1,
      tier: 1,
    }]);
  };

  const handleRemoveContainer = (index: number) => {
    setContainers(containers.filter((_, i) => i !== index));
  };

  const handleUpdateContainer = (index: number, field: keyof ContainerForm, value: any) => {
    const updated = [...containers];
    updated[index] = { ...updated[index], [field]: value };
    setContainers(updated);
  };

  const handleAddManifest = async () => {
    if (containers.some(c => !c.containerID.trim() || !c.cargoDescription.trim())) {
      return toast({
        title: 'Missing Information',
        description: 'Please fill in all container fields.',
        variant: 'destructive',
      });
    }

    setIsSubmitting(true);
    try {
      const addManifestUseCase = vesselVisitContainer.addCargoManifestUseCase();
      await addManifestUseCase.execute(vesselVisit.id, {
        manifestType,
        containers,
      });

      setContainers([{
        containerID: '',
        cargoDescription: '',
        cargoType: CargoType.General,
        bay: 1,
        row: 1,
        tier: 1,
      }]);
      await queryClient.invalidateQueries({ queryKey: ['vesselVisits'] });

      toast({
        title: '✅ Manifest added',
        description: `${manifestType} manifest added successfully.`,
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });

      onOpenChange(false);
    } catch (error: any) {
      let message = 'Failed to add manifest.';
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

  const handleRemoveManifest = async (type: ManifestType) => {
    setIsSubmitting(true);
    try {
      const removeManifestUseCase = vesselVisitContainer.removeCargoManifestUseCase();
      await removeManifestUseCase.execute(vesselVisit.id, type);

      await queryClient.invalidateQueries({ queryKey: ['vesselVisits'] });

      toast({
        title: '✅ Manifest removed',
        description: `${type} manifest removed successfully.`,
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });

      onOpenChange(false);
    } catch (error: any) {
      let message = 'Failed to remove manifest.';
      if (error?.response?.data?.message) message = error.response.data.message;
      else if (error?.response?.data?.detail) message = error.response.data.detail;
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
      <DialogContent className="max-w-3xl bg-white p-4 rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage Cargo Manifests</DialogTitle>
          <DialogDescription>
            Add or remove cargo manifests for vessel visit {displayImo(vesselVisit.imoNumber)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-3 rounded-lg border p-4">
            <h4 className="text-sm font-medium">Add New Manifest</h4>

            <div>
              <Label htmlFor="manifestType">Manifest Type</Label>
              <Select
                value={manifestType}
                onValueChange={(value) => setManifestType(value as ManifestType)}
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ManifestType.Loading}>Loading</SelectItem>
                  <SelectItem value={ManifestType.Unloading}>Unloading</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Containers</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddContainer}
                  disabled={isSubmitting}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Container
                </Button>
              </div>

              {containers.map((container, index) => (
                <div key={index} className="space-y-3 rounded-lg border bg-muted/50 p-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-medium">Container {index + 1}</h5>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveContainer(index)}
                      disabled={isSubmitting || containers.length === 1}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label>Container ID</Label>
                      <Input
                        placeholder="MSKU3881445"
                        value={container.containerID}
                        onChange={(e) => handleUpdateContainer(index, 'containerID', e.target.value)}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <Label>Cargo Type</Label>
                      <Select
                        value={container.cargoType}
                        onValueChange={(value) => handleUpdateContainer(index, 'cargoType', value as CargoType)}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={CargoType.General}>General</SelectItem>
                          <SelectItem value={CargoType.Reefer}>Reefer</SelectItem>
                          <SelectItem value={CargoType.Hazmat}>Hazmat</SelectItem>
                          <SelectItem value={CargoType.Oversized}>Oversized</SelectItem>
                          <SelectItem value={CargoType.Electronics}>Electronics</SelectItem>
                          <SelectItem value={CargoType.Other}>Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="sm:col-span-2">
                      <Label>Cargo Description</Label>
                      <Input
                        placeholder="Electronics"
                        value={container.cargoDescription}
                        onChange={(e) => handleUpdateContainer(index, 'cargoDescription', e.target.value)}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <Label>Bay</Label>
                      <Input
                        type="number"
                        value={container.bay}
                        onChange={(e) => handleUpdateContainer(index, 'bay', parseInt(e.target.value) || 1)}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <Label>Row</Label>
                      <Input
                        type="number"
                        value={container.row}
                        onChange={(e) => handleUpdateContainer(index, 'row', parseInt(e.target.value) || 1)}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <Label>Tier</Label>
                      <Input
                        type="number"
                        value={container.tier}
                        onChange={(e) => handleUpdateContainer(index, 'tier', parseInt(e.target.value) || 1)}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Button
              type="button"
              onClick={handleAddManifest}
              disabled={isSubmitting || vesselVisit.cargoManifests.length >= 2}
              className="w-full"
            >
              {isSubmitting ? <LoadingSpinner /> : 'Add Manifest'}
            </Button>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">Current Manifests ({vesselVisit.cargoManifests.length}/2)</h4>
            <div className="space-y-2">
              {vesselVisit.cargoManifests.length === 0 ? (
                <p className="text-sm text-muted-foreground">No manifests yet</p>
              ) : (
                vesselVisit.cargoManifests.map((manifest) => (
                  <div key={manifest.id} className="flex items-center justify-between p-3 border rounded">
                    <div className="text-sm">
                      <div className="font-medium">{manifest.manifestType}</div>
                      <div className="text-muted-foreground">
                        {manifest.containers.length} container(s)
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRemoveManifest(manifest.manifestType)}
                      disabled={isSubmitting}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

