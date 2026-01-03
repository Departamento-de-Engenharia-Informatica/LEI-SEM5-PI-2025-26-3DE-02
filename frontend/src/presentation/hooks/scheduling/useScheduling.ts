import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schedulingContainer } from '@/infrastructure/scheduling/di/schedulingContainer';
import {
  schedulingValidationSchema,
  schedulingDefaultValues,
  type SchedulingValidationData,
} from '@/domain/scheduling/validation/schedulingValidation';
import { ScheduleResponse } from '@/domain/scheduling/entities/ScheduleTask';
import { createOperationPlan } from '@/infrastructure/oem/OperationPlanApi';

import { useAuth } from '@/contexts/AuthContext';

/**
 * Hook for managing the scheduling form and calculation
 */
export function useScheduling() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [scheduleResult, setScheduleResult] = useState<ScheduleResponse | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<Error | null>(null);
  const [savedPlans, setSavedPlans] = useState<number | null>(null);
  const { user } = useAuth();

  const form = useForm<SchedulingValidationData>({
    resolver: zodResolver(schedulingValidationSchema) as any,
    defaultValues: schedulingDefaultValues,
  });

  const calculateSchedule = async (data: SchedulingValidationData) => {
    setIsLoading(true);
    setError(null);
    setScheduleResult(null);
    setSavedPlans(null);
    setSaveError(null);

    try {
      const result = await schedulingContainer.calculateDailyScheduleUseCase.execute({
        date: data.date,
        algorithm: data.algorithm,
        multiCrane: data.multiCrane,
      });
      setScheduleResult(result);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to calculate schedule');
      setError(error);
    } finally {
      setIsLoading(false);
    }
  };

  const resetSchedule = () => {
    setScheduleResult(null);
    setError(null);
    form.reset(schedulingDefaultValues);
    setSavedPlans(null);
    setSaveError(null);
  };

  const saveOperationPlans = async () => {
    if (!scheduleResult) {
      setSaveError(new Error('No schedule available to save'));
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    setSavedPlans(null);

    try {
      const date = form.getValues('date');
      const requestedAlgorithm = form.getValues('algorithm');
      const algorithmUsed = scheduleResult.selectedAlgorithm || requestedAlgorithm || 'heuristic';

      // Group tasks by normalized vessel id (trim + case-insensitive) to avoid accidental splits
      const plansByVessel = scheduleResult.result.reduce<Record<string, { originalVesselId: string; tasks: typeof scheduleResult.result }>>((acc, task) => {
        const rawId = task.vesselId ?? '';
        const key = rawId.trim().toUpperCase();
        if (!acc[key]) {
          acc[key] = { originalVesselId: rawId, tasks: [task] };
        } else {
          acc[key].tasks.push(task);
        }
        return acc;
      }, {});

      // Fetch all resource metadata to link correct types
      const [allResources, allStaff, allDocks, allStorage] = await Promise.all([
        import('@/infrastructure/resource/di/resourceContainer').then(m => m.resourceContainer.getAllResourcesUseCase().execute()),
        import('@/infrastructure/staff-member/di/staffMemberContainer').then(m => m.staffMemberContainer.getAllStaffMembersUseCase().execute()),
        import('@/infrastructure/dock/di/dockContainer').then(m => m.dockContainer.getAllDocksUseCase().execute()),
        import('@/infrastructure/storage-area/di/storageAreaContainer').then(m => m.storageAreaContainer.getAllStorageAreasUseCase().execute())
      ]);

      const getResourceKind = (id: string, defaultType: string) => {
        const res = allResources.find(r => r.id.toString() === id);
        return res ? res.kind : defaultType; // e.g. Crane_Fixed, Truck, etc.
      };

      // For Staff, Dock, Storage currently mostly generic, but we lookup to be safe/future-proof
      const getStaffType = (id: string) => {
        const s = allStaff.find(s => s.id === id);
        return 'Staff'; // Staff entity doesn't have subtype yet, but we have the object if needed
      };

      const getDockType = (id: string) => {
        const d = allDocks.find(d => d.id?.toString() === id);
        return 'Dock';
      };

      const getStorageType = (id: string) => {
        const s = allStorage.find(s => s.id?.toString() === id);
        return 'StorageArea';
      };

      let savedCount = 0;

      for (const [, group] of Object.entries(plansByVessel)) {
        const vvnId = group.originalVesselId;
        const tasks = group.tasks;

        // Parse vvnId as GUID or use a placeholder if invalid
        let vvnGuid: string;
        try {
          // Check if it's already a valid GUID format
          if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(vvnId)) {
            vvnGuid = vvnId;
          } else {
            // For now, use a placeholder (ideally map vessel ID to actual VVN GUID)
            console.warn(`[Scheduling] vesselId "${vvnId}" is not a valid GUID, using placeholder`);
            vvnGuid = '00000000-0000-0000-0000-000000000000';
          }
        } catch {
          vvnGuid = '00000000-0000-0000-0000-000000000000';
        }

        await createOperationPlan({
          vvnId: '00000000-0000-0000-0000-000000000000',
          targetDate: date,
          algorithm: algorithmUsed,
          notes: `Generated via SPA on ${new Date().toISOString()} (requested: ${requestedAlgorithm || 'heuristic'}, used: ${algorithmUsed})`,
          createdByName: user?.name || user?.email,
          createdByUserId: user?.id,
          tasks: tasks.map((task, idx) => ({
            vvnId: task.vesselId ?? '',
            vesselId: task.vesselId ?? '',
            sequenceNo: idx + 1,
            operationType: 'Loading/Unloading',
            location: task.dock,
            startWindow: task.start.toISOString(),
            endWindow: task.end.toISOString(),
            remarks: `Crane: ${task.crane || 'N/A'}`,
            resources: [
              task.crane ? {
                resourceId: task.crane,
                resourceType: getResourceKind(task.crane, 'Crane'),
                startWindow: task.start.toISOString(),
                endWindow: task.end.toISOString(),
                metadata: ''
              } : null,
              ...task.staff.map(staffId => ({
                resourceId: staffId,
                resourceType: getStaffType(staffId),
                startWindow: task.start.toISOString(),
                endWindow: task.end.toISOString(),
                metadata: ''
              })),
              task.storageArea ? {
                resourceId: task.storageArea,
                resourceType: getStorageType(task.storageArea),
                startWindow: task.start.toISOString(),
                endWindow: task.end.toISOString(),
                metadata: ''
              } : null,
              task.dock ? {
                resourceId: task.dock,
                resourceType: getDockType(task.dock),
                startWindow: task.start.toISOString(),
                endWindow: task.end.toISOString(),
                metadata: ''
              } : null
            ].filter((r): r is NonNullable<typeof r> => Boolean(r))
          }))
        });

        savedCount += 1;
      }

      setSavedPlans(savedCount);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to save operation plans');
      setSaveError(error);
    } finally {
      setIsSaving(false);
    }
  };

  return {
    form,
    isLoading,
    error,
    scheduleResult,
    calculateSchedule,
    resetSchedule,
    isSaving,
    saveError,
    savedPlans,
    saveOperationPlans,
  };
}

