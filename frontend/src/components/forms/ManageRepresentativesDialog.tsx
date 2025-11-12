import { Organization, organizationService } from '@/services/organizationService';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Representative, representativeService } from '@/services/representativeService';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { Check, ChevronsUpDown, Plus, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';

interface ManageRepresentativesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization: Organization;
}

export function ManageRepresentativesDialog({
  open,
  onOpenChange,
  organization,
}: ManageRepresentativesDialogProps) {
  const queryClient = useQueryClient();

  const [representatives, setRepresentatives] = useState<Representative[]>([]);
  const [allReps, setAllReps] = useState<Representative[]>([]);
  const [isLoadingReps, setIsLoadingReps] = useState(false);
  const [newRepId, setNewRepId] = useState('');
  const [isProcessingRep, setIsProcessingRep] = useState(false);

  // Load representatives when dialog opens
  useEffect(() => {
    if (open) {
      setIsLoadingReps(true);
      setRepresentatives(organization?.representatives || []);

      void representativeService
        .getAll()
        .then((data) => {
          setAllReps(data);
        })
        .catch(() =>
          toast({
            title: 'Error',
            description: 'Failed to load representatives',
            variant: 'destructive',
          }),
        )
        .finally(() => setIsLoadingReps(false));
    } else {
      setNewRepId('');
      setRepresentatives([]);
      setAllReps([]);
    }
  }, [open, organization?.id]);

  useEffect(() => {
    if (open && organization?.representatives) {
      setRepresentatives(organization.representatives);
    }
  }, [organization?.representatives, open]);

  const handleAddRepresentative = useCallback(async () => {
    if (!organization) return;

    const id = newRepId.trim();
    if (!id) {
      return toast({
        title: 'Missing ID',
        description: 'Please select a representative.',
        variant: 'destructive',
      });
    }

    const repToAdd = allReps.find((r) => String(r.citizenId) === id);
    if (!repToAdd) {
      return toast({
        title: 'Error',
        description: 'Representative not found.',
        variant: 'destructive',
      });
    }

    if (representatives.some((r) => r.citizenId === repToAdd.citizenId)) {
      return toast({
        title: 'Already added',
        description: 'This representative is already in the list.',
        variant: 'destructive',
      });
    }

    setIsProcessingRep(true);
    try {
      const updated = await organizationService.addRepresentative(organization, repToAdd);
      console.log('API response after adding:', updated);

      setRepresentatives(updated.representatives || []);

      setNewRepId('');

      await queryClient.invalidateQueries({ queryKey: ['organizations'] });

      toast({
        title: '✅ Representative added',
        description: `${repToAdd.name} added successfully.`,
        variant: 'default',
        duration: 2500,
        className: 'bg-green-50 border-green-200',
      });

      onOpenChange(false);
    } catch (error: any) {
      console.error('Error adding representative:', error);
      console.error('Error response:', error?.response);
      console.error('Error data:', error?.response?.data);

      let message = 'Failed to add representative.';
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
      setIsProcessingRep(false);
    }
  }, [organization, newRepId, allReps, representatives, queryClient, onOpenChange]);

  const repsToAdd = useMemo(() => {
    return allReps.filter((r) => !representatives.some((rep) => rep.citizenId === r.citizenId));
  }, [allReps, representatives]);

  const handleRemoveRepresentative = useCallback(
    async (rep: Representative) => {
      if (!organization) return;

      setIsProcessingRep(true);
      try {
        const updated = await organizationService.removeRepresentative(organization, rep);
        console.log('API response after removing:', updated);

        setRepresentatives(updated.representatives || []);

        await queryClient.invalidateQueries({ queryKey: ['organizations'] });

        toast({
          title: '✅ Representative removed',
          description: `${rep.name || rep.citizenId} removed successfully.`,
          variant: 'default',
          duration: 2500,
          className: 'bg-green-50 border-green-200',
        });

        onOpenChange(false);
      } catch (error: any) {
        console.error('Error removing representative:', error);
        console.error('Error response:', error?.response);
        console.error('Error data:', error?.response?.data);

        let message = 'Failed to remove representative.';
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
        setIsProcessingRep(false);
      }
    },
    [organization, queryClient, onOpenChange],
  );

  const renderRepresentatives = useMemo(() => {
    if (!representatives || representatives.length === 0) {
      return (
        <span className="text-sm text-muted-foreground p-2">No representatives assigned yet</span>
      );
    }

    return representatives.map((rep) => (
      <Badge
        key={rep.citizenId}
        variant="secondary"
        className="gap-1 text-sm px-3 py-1 font-semibold bg-blue-100 text-blue-900 hover:bg-blue-200 rounded-lg"
      >
        {rep.name || rep.citizenId}
        <button
          type="button"
          onClick={() => handleRemoveRepresentative(rep)}
          className="ml-1 hover:text-destructive"
          aria-label="Remove representative"
          disabled={isProcessingRep}
        >
          <X className="h-3 w-3" />
        </button>
      </Badge>
    ));
  }, [representatives, handleRemoveRepresentative, isProcessingRep]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-white p-4 rounded-xl shadow-2xl">
        <DialogHeader>
          <DialogTitle>Manage Representatives - {organization.legalName}</DialogTitle>
          <DialogDescription>
            Add or remove representatives for this organization.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <fieldset className="space-y-2 border p-3 rounded-md">
            <legend className="font-semibold text-sm px-2 text-gray-700">Representatives</legend>

            {isLoadingReps ? (
              <div className="flex justify-center p-4">
                <LoadingSpinner text="Loading representatives..." />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-between bg-white h-10"
                        disabled={isProcessingRep || repsToAdd.length === 0}
                      >
                        {newRepId
                          ? allReps.find((r) => String(r.citizenId) === newRepId)?.name || newRepId
                          : repsToAdd.length === 0
                          ? 'No representatives available'
                          : 'Select a Representative'}
                        <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 shrink-0" />
                      </Button>
                    </PopoverTrigger>

                    <PopoverContent className="w-full bg-white">
                      <Command
                        filter={(value, search) => {
                          const rep = repsToAdd.find((r) => String(r.citizenId) === value);
                          if (!rep) return 0;
                          const searchLower = search.toLowerCase();
                          return rep.name.toLowerCase().includes(searchLower) ||
                            String(rep.citizenId) === search
                            ? 1
                            : 0;
                        }}
                      >
                        <CommandInput placeholder="Search by ID or Name..." />
                        <CommandList>
                          <CommandEmpty>No representative found.</CommandEmpty>
                          <CommandGroup>
                            {repsToAdd.map((rep) => (
                              <CommandItem
                                key={rep.citizenId}
                                value={String(rep.citizenId)}
                                onSelect={(val) => setNewRepId(val)}
                              >
                                <Check
                                  className={cn(
                                    'mr-2 h-4 w-4',
                                    rep.citizenId === Number(newRepId)
                                      ? 'opacity-100'
                                      : 'opacity-0',
                                  )}
                                />
                                {rep.name || rep.citizenId}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  <Button
                    type="button"
                    onClick={handleAddRepresentative}
                    className="gap-2 bg-blue-600 text-white hover:bg-primary/90 h-10 flex items-center justify-center"
                    disabled={isProcessingRep || !newRepId}
                    size="icon"
                  >
                    {isProcessingRep ? <LoadingSpinner /> : <Plus className="h-4 w-4" />}
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border rounded-md">
                  {renderRepresentatives}
                </div>
              </div>
            )}
          </fieldset>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isProcessingRep}
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}