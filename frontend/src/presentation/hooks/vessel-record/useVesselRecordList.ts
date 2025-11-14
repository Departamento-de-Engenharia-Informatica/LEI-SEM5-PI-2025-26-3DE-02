/**
 * Presentation Layer - Custom Hook for List Operations
 * Manages state and operations for vessel record list
 */
import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { vesselRecordContainer } from '@/infrastructure/vessel-record/di/vesselRecordContainer';
import { VesselRecord } from '@/domain/vessel-record/entities/VesselRecord';

export function useVesselRecordList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: vesselRecords = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['vesselRecords'],
    queryFn: () => vesselRecordContainer.getAllVesselRecordsUseCase().execute(),
  });

  const filteredVesselRecords = useMemo(() => {
    if (!searchQuery) return vesselRecords;

    const query = searchQuery.toLowerCase();
    return vesselRecords.filter(
      (vr: VesselRecord) =>
        vr.name.toLowerCase().includes(query) ||
        vr.imoNumber.toLowerCase().includes(query) ||
        vr.vesselOwner.toLowerCase().includes(query) ||
        vr.vesselOperator.toLowerCase().includes(query)
    );
  }, [vesselRecords, searchQuery]);

  return {
    vesselRecords: filteredVesselRecords,
    allVesselRecords: vesselRecords,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}

