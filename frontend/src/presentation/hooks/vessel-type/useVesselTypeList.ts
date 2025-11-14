/**
 * Presentation Layer - Custom Hook for List Operations
 * Manages state and operations for vessel type list
 */
import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { vesselTypeContainer } from '@/infrastructure/vessel-type/di/vesselTypeContainer';
import { VesselType } from '@/domain/vessel-type/entities/VesselType';

export function useVesselTypeList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: vesselTypes = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['vesselTypes'],
    queryFn: () => vesselTypeContainer.getAllVesselTypesUseCase().execute(),
  });

  const filteredVesselTypes = useMemo(() => {
    if (!searchQuery) return vesselTypes;

    const query = searchQuery.toLowerCase();
    return vesselTypes.filter(
      (vt: VesselType) =>
        vt.name.toLowerCase().includes(query) ||
        vt.description?.toLowerCase().includes(query)
    );
  }, [vesselTypes, searchQuery]);

  return {
    vesselTypes: filteredVesselTypes,
    allVesselTypes: vesselTypes,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}

